# Comprehensive Automated Audit Verification Suite
$auditLog = @()

function Log-Test($id, $category, $name, $expected, $actual, $passed) {
  return [PSCustomObject]@{
    ID = $id
    Category = $category
    TestName = $name
    Status = $(if ($passed) { "PASS" } else { "FAIL" })
    Expected = $expected
    Actual = $actual
  }
}

# 1. Health & Database Accuracy
$health = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/health"
$isAtlasFalselyReported = ($health.database.isAtlasConnected -eq $true -and $health.database.storageMode -ne "mongodb-atlas")
$auditLog += Log-Test "TC-01" "System Health" "Atlas Connection Truthfulness" "isAtlasConnected=False" "isAtlasConnected=$($health.database.isAtlasConnected), mode=$($health.database.storageMode)" (-not $isAtlasFalselyReported)

# 2. Gemini Status Accuracy
$geminiAccurate = ($health.aiEngine.configured -eq $false -and $health.aiEngine.mode -eq "static-code-heuristic-fallback")
$auditLog += Log-Test "TC-02" "AI Engine" "Gemini Config Accuracy" "configured=False, fallback" "configured=$($health.aiEngine.configured), mode=$($health.aiEngine.mode)" $geminiAccurate

# 3. Authentication - Register Validation
try {
  $null = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/auth/register" -Method Post -Body (@{ email = "invalid"; password = "123"; name = "" } | ConvertTo-Json) -ContentType "application/json" -ErrorAction Stop
  $auditLog += Log-Test "TC-03" "Auth API" "Register Validation Reject" "HTTP 422" "HTTP 200" $false
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  $auditLog += Log-Test "TC-03" "Auth API" "Register Validation Reject" "HTTP 422" "HTTP $code" ($code -eq 422)
}

# 4. Authentication - Demo Separation
$demoLogin = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/auth/login" -Method Post -Body (@{ email = "demo@repoproof.ai"; password = "any" } | ConvertTo-Json) -ContentType "application/json"
$demoToken = $demoLogin.data.token
$isDemoUser = $demoLogin.data.user.isDemo
$authMethod = $demoLogin.data.user.authMethod
$auditLog += Log-Test "TC-04" "Auth API" "Demo Separation in Auth" "isDemo=True, authMethod=simulated-demo" "isDemo=$isDemoUser, authMethod=$authMethod" ($isDemoUser -eq $true -and $authMethod -eq "simulated-demo")

# 5. Protected Endpoint (No Auth)
try {
  $null = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/auth/me" -Method Get -ErrorAction Stop
  $auditLog += Log-Test "TC-05" "Security" "Reject Unauthenticated Me" "HTTP 401" "HTTP 200" $false
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  $auditLog += Log-Test "TC-05" "Security" "Reject Unauthenticated Me" "HTTP 401" "HTTP $code" ($code -eq 401)
}

# 6. Protected Endpoint (With Bearer Token)
$headers = @{ Authorization = "Bearer $demoToken" }
$me = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/auth/me" -Method Get -Headers $headers
$auditLog += Log-Test "TC-06" "Security" "Bearer Token Auth Verification" "demo@repoproof.ai" "$($me.data.email)" ($me.data.email -eq "demo@repoproof.ai")

# 7. Validation - Repo Import Format
try {
  $null = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/repositories/import" -Method Post -Headers $headers -Body (@{ repoUrlOrName = "illegalformat" } | ConvertTo-Json) -ContentType "application/json" -ErrorAction Stop
  $auditLog += Log-Test "TC-07" "Validation" "Repo Import URL Validation" "HTTP 422" "HTTP 200" $false
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  $auditLog += Log-Test "TC-07" "Validation" "Repo Import URL Validation" "HTTP 422" "HTTP $code" ($code -eq 422)
}

# 8. Validation - Trigger Analysis Missing RepositoryId
try {
  $null = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/analyses/trigger" -Method Post -Headers $headers -Body (@{} | ConvertTo-Json) -ContentType "application/json" -ErrorAction Stop
  $auditLog += Log-Test "TC-08" "Validation" "Trigger Analysis Missing Payload" "HTTP 422" "HTTP 200" $false
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  $auditLog += Log-Test "TC-08" "Validation" "Trigger Analysis Missing Payload" "HTTP 422" "HTTP $code" ($code -eq 422)
}

# 9. Validation - Generate Interview Missing RepositoryId
try {
  $null = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/interviews/generate" -Method Post -Headers $headers -Body (@{} | ConvertTo-Json) -ContentType "application/json" -ErrorAction Stop
  $auditLog += Log-Test "TC-09" "Validation" "Generate Interview Missing Payload" "HTTP 422" "HTTP 200" $false
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  $auditLog += Log-Test "TC-09" "Validation" "Generate Interview Missing Payload" "HTTP 422" "HTTP $code" ($code -eq 422)
}

# 10. Error Handling - 404 on Missing Resource
try {
  $null = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/reports/missing-slug-999" -Method Get -ErrorAction Stop
  $auditLog += Log-Test "TC-10" "Error Handling" "Missing Report Slug" "HTTP 404" "HTTP 200" $false
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  $auditLog += Log-Test "TC-10" "Error Handling" "Missing Report Slug" "HTTP 404" "HTTP $code" ($code -eq 404)
}

# 11-19. Frontend 9 Pages Render Tests
$frontendRoutes = @(
  @{ id = "TC-11"; route = "/"; name = "Landing Page" },
  @{ id = "TC-12"; route = "/login"; name = "Auth Page (Login/Register)" },
  @{ id = "TC-13"; route = "/dashboard"; name = "Developer Dashboard" },
  @{ id = "TC-14"; route = "/repositories"; name = "Repository Explorer" },
  @{ id = "TC-15"; route = "/repositories/repo-001/analysis"; name = "Repository Analysis Details" },
  @{ id = "TC-16"; route = "/skills"; name = "Skill Verification Report" },
  @{ id = "TC-17"; route = "/interview"; name = "AI Technical Interview" },
  @{ id = "TC-18"; route = "/profile"; name = "Developer Profile" },
  @{ id = "TC-19"; route = "/settings"; name = "Settings Page" }
)

foreach ($r in $frontendRoutes) {
  try {
    $res = Invoke-WebRequest -Uri "http://localhost:5173$($r.route)" -UseBasicParsing -ErrorAction Stop
    $passed = ($res.StatusCode -eq 200 -and $res.Content.Contains('<div id="root"></div>'))
    $auditLog += Log-Test $r.id "Frontend Routing" $r.name "HTTP 200 + Root Mount" "HTTP $($res.StatusCode)" $passed
  } catch {
    $auditLog += Log-Test $r.id "Frontend Routing" $r.name "HTTP 200 + Root Mount" "Failed" $false
  }
}

# 20. Secret Leak Scan
$secretMatches = Get-ChildItem -Path frontend/src -Recurse -File | Select-String -Pattern "AIza[a-zA-Z0-9_\-]{30,}|sk-[a-zA-Z0-9_\-]{30,}|ghp_[a-zA-Z0-9_\-]{30,}"
$noSecretsFound = ($secretMatches.Count -eq 0)
$auditLog += Log-Test "TC-20" "Security Scan" "Frontend Secret Exposure" "0 Hardcoded Secrets" "$($secretMatches.Count) Found" $noSecretsFound

# Output Table
$auditLog | Format-Table ID, Category, TestName, Status, Actual -AutoSize

param(
    [string]$Token
)

if (-not $Token) {
    if ($env:GH_TOKEN) {
        $Token = $env:GH_TOKEN
    }
    else {
        Write-Error "Please provide a GitHub Token via -Token parameter or GH_TOKEN environment variable."
        exit 1
    }
}

$RepoOwner = "allin75"
$RepoName = "ip-manager-nodejs"
$PackageJson = Get-Content "package.json" | ConvertFrom-Json
$Version = $PackageJson.version
$TagName = "v$Version"
$ReleaseName = "IP Manager v$Version"
$TargetCommitish = "main" # or main

$Headers = @{
    "Authorization" = "Bearer $Token"
    "Accept"        = "application/vnd.github.v3+json"
    "User-Agent"    = "PowerShell-Release-Script"
}

Write-Host "Preparing release for $RepoOwner/$RepoName version $Version ($TagName)..."

# 1. Check or Create Release
$ReleaseUrl = "https://api.github.com/repos/$RepoOwner/$RepoName/releases"
$Release = $null

Write-Host "Checking for existing release by tag '$TagName'..."
try {
    # Direct lookup by tag (Handles draft if token has permissions? No, drafts need to be listed)
    # Actually, try to find published release first.
    try {
        $Release = Invoke-RestMethod -Uri "$ReleaseUrl/tags/$TagName" -Method Get -Headers $Headers
        Write-Host "Found existing release: $($Release.id)"
    }
    catch {
        # 404 means not found
        if ($_.Exception.Response.StatusCode -ne "NotFound") {
            Write-Warning "Error checking tag: $($_.Exception.Message)"
        }
    }

    # If not found by tag, check drafts by listing (for safety)
    if (-not $Release) {
        Write-Host "Checking for existing draft release..."
        $AllReleases = Invoke-RestMethod -Uri $ReleaseUrl -Method Get -Headers $Headers
        $Release = $AllReleases | Where-Object { $_.tag_name -eq $TagName }
        if ($Release) { Write-Host "Found existing draft release: $($Release.id)" }
    }
}
catch {
    Write-Host "Could not fetch existing releases: $($_.Exception.Message)"
}

if (-not $Release) {
    Write-Host "Release not found. Creating..."
    $Body = @{
        tag_name         = $TagName
        target_commitish = $TargetCommitish
        name             = $ReleaseName
        body             = "Release $Version"
        draft            = $false
        prerelease       = $false
    } | ConvertTo-Json

    try {
        $Release = Invoke-RestMethod -Uri $ReleaseUrl -Method Post -Headers $Headers -Body $Body -ContentType "application/json"
        Write-Host "Release created successfully."
    }
    catch {
        Write-Error "Failed to create release: $($_.Exception.Message)"
        if ($_.Exception.Response) {
            # Try to read response body
            try {
                $Reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
                $ResponseBody = $Reader.ReadToEnd()
                Write-Host "Response Body: $ResponseBody"
            }
            catch {}
        }
        exit 1
    }
}

$UploadUrl = $Release.upload_url -replace "\{.*\}", ""
Write-Host "Upload URL: $UploadUrl"

# 2. Find Artifact
$ExeFile = Get-ChildItem -Path "dist_electron" -Filter "*.exe" | Select-Object -First 1
if (-not $ExeFile) {
    Write-Error "No .exe file found in dist_electron folder."
    exit 1
}

Write-Host "Found artifact: $($ExeFile.Name)"

# 3. Upload Artifact
$UploadUri = "$UploadUrl?name=$($ExeFile.Name)"
$FileContent = [System.IO.File]::ReadAllBytes($ExeFile.FullName)

Write-Host "Uploading artifact (Size: $($ExeFile.Length) bytes)..."

try {
    # Using WebClient for upload due to potential issues with Invoke-RestMethod and binary data in older PS
    $WebClient = New-Object System.Net.WebClient
    $WebClient.Headers.Add("Authorization", "Bearer $Token")
    $WebClient.Headers.Add("Content-Type", "application/octet-stream")
    $WebClient.Headers.Add("User-Agent", "PowerShell-Release-Script")
    
    $ResponseBytes = $WebClient.UploadData($UploadUri, "POST", $FileContent)
    $Response = [System.Text.Encoding]::UTF8.GetString($ResponseBytes) | ConvertFrom-Json
    
    Write-Host "Upload complete: $($Response.browser_download_url)"
}
catch {
    Write-Host "Upload failed: $($_.Exception.Message)"
    # Try to delete if it failed (maybe partially uploaded?)
    exit 1
}

Write-Host "Release process completed successfully!"

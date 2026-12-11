# Agente diario de Instagram: lo lanza el Programador de tareas de Windows (L-V 13:00, o al encender el PC si estaba apagado,
# y otra vez a las 17:00 por si a mediodía no pudo). Hace lo que queda pendiente de la lista del día (seguir y comentar);
# si no hay nada pendiente, termina en segundos. Lo que no haga, a las 19:00 se le manda a Telegram como lista para el móvil.
# Nunca corren dos a la vez (candado) y a las 18:45 se corta, para no pisarse con la lista del móvil.
$ErrorActionPreference = 'Continue'
$OutputEncoding = [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo
$log = Join-Path $PSScriptRoot ("logs\" + (Get-Date -Format 'yyyy-MM-dd') + '.log')
New-Item -ItemType Directory -Force (Join-Path $PSScriptRoot 'logs') | Out-Null

$candado = New-Object System.Threading.Mutex($false, 'Global\TransformaConIA-Instagram')
if (-not $candado.WaitOne(0)) { "$(Get-Date -Format s) ya hay otro en marcha" | Out-File -Append $log; exit 0 }
try {
  # 20-11-2026: los lunes, antes de nada, se rehacen los grupos del día con lo último del Radar (incluida la cantera):
  # lo ya hecho no se toca; lo pendiente se reparte de nuevo para las 3 semanas siguientes
  $marca = Join-Path $PSScriptRoot ("logs\grupos-" + (Get-Date -Format 'yyyy-MM-dd') + '.ok')
  if ((Get-Date).DayOfWeek -eq 'Monday' -and -not (Test-Path $marca)) {
    node --env-file=.env.local n8n/ig-grupos.mjs --dias=15 2>&1 | Out-File -Append $log
    New-Item -ItemType File -Force $marca | Out-Null
  }
  $corte = (Get-Date).Date.AddHours(18).AddMinutes(45)
  if ((Get-Date) -ge $corte) {
    # 19-11-2026: si el PC se enciende tarde y hoy no se ha hecho nada, se hace igual (hasta las 22:30): la lista del móvil
    # de las 19:00 sale vacía cuando el ordenador ha estado apagado, así que no hay nada con lo que pisarse
    $hoy = node n8n/ig-plan.mjs hoy --tarde | Out-String
    # 08-12-2026: desde los grupos del Radar (20-11) la lista llega como "grupo", no como "buscar_lista": antes solo se
    # miraba "buscar_lista" y el arranque tardío decía siempre «fuera de hora» (07 y 08-12 sin hacer)
    if ((Get-Date).Hour -ge 22 -or $hoy -notmatch '"(buscar_lista|grupo)"') { "$(Get-Date -Format s) fuera de hora" | Out-File -Append $log; exit 0 }
    $corte = (Get-Date).Date.AddHours(22).AddMinutes(30)
    "$(Get-Date -Format s) encendido tarde y sin hacer: lo hago ahora" | Out-File -Append $log
  } else {
    $hoy = node n8n/ig-plan.mjs hoy | Out-String
  }
  if ($hoy -match 'nada_que_hacer') { "$(Get-Date -Format s) nada pendiente" | Out-File -Append $log; exit 0 }

  $prompt = "Eres el agente diario de Instagram de Transforma con IA. Sigue al pie de la letra agente-ig/INSTRUCCIONES.md (léelo primero). Tareas pendientes de hoy:`n$hoy"
  $tools = 'Read,ToolSearch,Bash(node n8n/ig-plan.mjs:*),mcp__chrome-ig,mcp__plugin_ecc_chrome-devtools'
  $salida = Join-Path $PSScriptRoot ("logs\" + (Get-Date -Format 'yyyy-MM-dd_HHmm') + '-claude.log')
  $p = Start-Process -FilePath "$env:USERPROFILE\.local\bin\claude.exe" -NoNewWindow -PassThru `
    -ArgumentList @('-p', ('"' + $prompt.Replace('"', '\"') + '"'), '--allowedTools', ('"' + $tools + '"'), '--max-turns', '200') `
    -RedirectStandardOutput $salida -RedirectStandardError ($salida + '.err')
  $null = $p.Handle  # sin esto, ExitCode sale vacío al terminar («terminado (código )»)
  $segundos = [int]($corte - (Get-Date)).TotalSeconds
  if (-not $p.WaitForExit($segundos * 1000)) {
    Stop-Process -Id $p.Id -Force
    "$(Get-Date -Format s) cortado a las $($corte.ToString('HH:mm'))" | Out-File -Append $log
    node n8n/ig-plan.mjs hecho "Me he quedado sin tiempo en el ordenador; lo que falte te llega a las 19:00 en la lista del móvil." | Out-Null
  }
  "$(Get-Date -Format s) terminado (código $($p.ExitCode))" | Out-File -Append $log
  # 08-12-2026: del 01 al 03-12 Claude no pudo entrar (sesión caducada) y nadie se enteró: ahora queda dicho en el informe del día
  $err = Get-Content -Raw -ErrorAction SilentlyContinue ($salida + '.err')
  if ($err -match 'Failed to authenticate|auth login|setup-token') {
    "$(Get-Date -Format s) SESIÓN DE CLAUDE CADUCADA" | Out-File -Append $log
    node n8n/ig-plan.mjs hecho "PARADO: el ordenador no ha podido entrar en Claude (sesión caducada). Hay que abrir una terminal y hacer «claude auth login»; hoy no se ha hecho nada en Instagram." | Out-Null
  }
} finally {
  $candado.ReleaseMutex()
}

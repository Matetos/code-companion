import type { Child, EngineInterface } from 'claude-code'

// Sous Windows, l'app ne joue pas les sons d'un mod. Un lecteur de Windows reste donc ouvert à côté : le lancer
// pour chaque bruit prendrait une demi-seconde. Il reçoit « volume|nom » par ligne, et s'arrête tout seul après
// une minute de silence, car il occupe une centaine de mégaoctets, ou quand la discussion se ferme.
const LECTEUR = `
Add-Type -AssemblyName PresentationCore,WindowsBase
$d=[Windows.Threading.Dispatcher]::CurrentDispatcher
$r=New-Object IO.StreamReader([Console]::OpenStandardInput())
$pistes=@{}
$dernier=[DateTime]::UtcNow
$l=$r.ReadLineAsync()
while($true){
  while($l.IsCompleted){
    if($null -eq $l.Result){exit}
    $v,$n=$l.Result.Split('|')
    if($n -match '^[a-z-]+$'){
      if(-not $pistes[$n]){
        $p=New-Object Windows.Media.MediaPlayer
        $p.Open([Uri](Join-Path $env:COMPANION_SONS ($n+'.wav')))
        $pistes[$n]=$p
      }
      $p=$pistes[$n]
      $p.Volume=[double]::Parse($v,[Globalization.CultureInfo]::InvariantCulture)
      $p.Stop()
      $p.Play()
      $dernier=[DateTime]::UtcNow
    }
    $l=$r.ReadLineAsync()
  }
  $d.Invoke([Action]{},[Windows.Threading.DispatcherPriority]::Background)
  $calme=([DateTime]::UtcNow-$dernier).TotalSeconds
  if($calme -gt 60){exit}
  Start-Sleep -Milliseconds $(if($calme -gt 10){60}else{12})
}`

let ouverture: Promise<Child> | undefined

async function envoyer($: EngineInterface, ligne: string) {
  ouverture ??= $.process
    .open({ argv: ['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', LECTEUR], env: { COMPANION_SONS: `${$.plugin.root}/sons` } })
    .then(({ token }) => token)
  await $.process.send({ token: await ouverture, text: ligne })
}

/** Joue un bruit ; `volume` va de 0 à 1. */
export async function jouerSon($: EngineInterface, son: string, volume: number) {
  if ((await $.env.get('OS')) !== 'Windows_NT') {
    await $.audio.play({ asset: `sons/${son}.wav` }, { gain: volume })

    return
  }
  const ligne = `${volume}|${son}\n`

  try {
    await envoyer($, ligne)
  } catch {
    // Il s'était arrêté : on le relance, une fois.
    ouverture = undefined
    await envoyer($, ligne)
  }
}

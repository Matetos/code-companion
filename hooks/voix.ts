import type { Parlee } from './langues'

// L'app n'a pas de synthèse vocale sous Windows : on prend celle de Windows, une voix de la langue affichée d'abord.
// Le texte passe par l'entrée standard, jamais dans la commande.
const parole = (langue: Parlee) =>
  '$e=[Text.Encoding]::UTF8;$t=(New-Object IO.StreamReader([Console]::OpenStandardInput(),$e)).ReadToEnd();' +
  'Add-Type -AssemblyName System.Speech;$v=New-Object System.Speech.Synthesis.SpeechSynthesizer;$v.Rate=1;' +
  `$f=$v.GetInstalledVoices()|Where-Object{$_.Enabled -and $_.VoiceInfo.Culture.Name -like '${langue}*'}|Select-Object -First 1;` +
  'if($f){$v.SelectVoice($f.VoiceInfo.Name)};$v.Speak($t)'

export const commandeVoix = (langue: Parlee) => ['powershell.exe', '-NoProfile', '-NonInteractive', '-Command', parole(langue)]

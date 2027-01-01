# Code Companion

![Un petit Claude orange tape sur son clavier, posé sur la barre de texte ; une soucoupe enlève son bébé bleu](docs/banniere.gif)

**A tiny living Claude above your prompt, with animated scenery, babies, gauges and mini-games.**<br>
**Un petit Claude vivant au-dessus de ta barre de texte, avec des décors animés, des bébés, des jauges et des mini-jeux.**

**[Français](#français) · [English](#english)**

## L’installer · Install it

Ouvre une discussion dans l’onglet **Code** de Claude Desktop, sur ton ordinateur, et colle :<br>
*Open a conversation in the **Code** tab of Claude Desktop, on your own computer, and paste:*

```
Installe ce mod / Install this mod: https://github.com/Matetos/code-companion
```

Claude s’occupe du reste. / *Claude does the rest.*

> **Claude**: your steps are in [Instructions for Claude](#instructions-for-claude), at the end of this page.

## Français

Un petit Claude vit au-dessus de ta barre de texte, dans l’onglet Code de Claude Desktop. Il va lire tes messages,
travaille quand Claude travaille, s’occupe quand il attend, et chaque discussion a son décor animé.

![Les décors des thèmes](docs/themes.png)

![Six Claude : magicien, lecteur, pirate, énervé au clavier, avec une glace, sur un tapis volant](docs/claude.png)

**Ce qu’il y a dedans**

- **39 thèmes animés**, plus un que tu composes toi-même. Chaque projet garde le sien, et le flou se règle.
- **Claude** : 38 objets, 76 attitudes, 5 caractères (normal, violent, gentil, rieur, calme). Attrape-le à la souris,
  lance-le, ou fais un clic droit sur lui.
- **Sa garde-robe** : 97 accessoires, 20 tenues, 11 matières, des couleurs, et l’ampoule de son antenne.
- **Ses petits** : un par sous-discussion, de la couleur de ce qu’elle fait. Ils ne parlent pas. Un clic ouvre la discussion.
- **Des infos au bord droit** : limites de la session et de la semaine, mémoire, jetons, coût estimé, minuteur,
  liste du jour… 21 au choix, et un bilan de ta journée.
- **Des objectifs** : plus vous passez de temps ensemble, plus il sort d’objets, de tenues et de jeux. Les thèmes et les
  caractères sont là dès le début, et un bouton ouvre tout d’un coup si tu n’as pas envie de jouer. Trois petits défis
  arrivent chaque lundi, et ceux que tu laisses ne te coûtent rien.
- **Des mini-jeux** et des bruitages.
- Le tout en français ou en anglais, selon ton ordinateur.

![Quatre scènes entre Claude et un petit : la tarte, la soucoupe, la fusée, le ballon](docs/scenes.png)

### Installer à la main

Il faut une version récente de Claude Desktop ou de Claude Code.

**Le dépôt est privé** : il faut d’abord y être invité sur GitHub et avoir accepté l’invitation, puis que GitHub soit
configuré sur ton ordinateur : une clé SSH, ou `gh auth login` suivi de `gh auth setup-git`. L’installation ne demande
jamais de mot de passe : sans cela, elle échoue.

**Dans l’app** : le « + » à côté de la barre de texte → *Plugins* → *Ajouter une marketplace*, écrire
`Matetos/code-companion`, puis ajouter *code-companion*.

**Dans un terminal**, à taper dans Claude Code :

```
/plugin install code-companion --marketplace Matetos/code-companion
```

Réponds `y` pour ajouter la marketplace, puis Entrée pour l’installer partout. Ou, sans ouvrir Claude Code :

```
claude plugin install code-companion --marketplace Matetos/code-companion
```

Les discussions déjà ouvertes ne changent qu’après avoir quitté l’app pour de bon, puis l’avoir rouverte.

### S’en servir

| Commande | Ce qu’elle fait |
| --- | --- |
| `/ambiance` | Choisir le thème de la discussion, du projet ou de tout |
| `/reglages` | Sa taille, son caractère, ses bruits, ce qui s’affiche, la langue |
| `/jouer` | Ouvrir ou fermer les mini-jeux |
| `/lire` | Lire la dernière réponse à voix haute, ou arrêter |
| `/telephone` | Montrer sur ton iPhone si Claude travaille |
| `/sauvegarde` | Garder tes réglages et tes objectifs dans un fichier ; `/sauvegarde reprendre` pour les remettre |
| `/bienvenue` | Revoir l’accueil |
| `/diagnostic` | Si quelque chose cloche : ce qui marche, et quoi faire |

Le plus simple reste le clic droit sur Claude. La première fois, il se présente tout seul et te laisse choisir sa
couleur, son caractère et le décor ; `/bienvenue` le fait recommencer.

**Trop vivant ?** Dans `/reglages`, tu peux le rendre plus calme, plus petit, muet, ou le cacher.

**Tes projets** portent le nom de leur dossier. Pour les nommer autrement, crée le fichier `.claude/code-companion.json`
dans ton dossier personnel :

```json
{
  "dictee": false,
  "projets": [{ "nom": "Mon jeu", "ambiance": "arcade", "motif": "mon-jeu|prototype" }]
}
```

`motif` est ce qu’on reconnaît dans le nom du dossier. Avec `"dictee": true`, Claude est prévenu que tes messages sont
dictés à la voix, et que certains mots peuvent être mal transcrits.

**Changer d’ordinateur.** `/sauvegarde` écrit un fichier `code-companion-….json` dans Téléchargements. Mets-le dans le même
dossier de l’autre ordinateur, puis tape `/sauvegarde reprendre`. Tes objectifs s’ajoutent à ceux de là-bas, rien ne se
perd. Il contient le nom de tes projets : garde-le pour toi.

**Sur ton iPhone.** Un widget peut montrer Claude au travail et ses bébés. Dis à Claude : « Fais-moi le widget iPhone du
dossier `telephone` du mod code-companion ». Il le crée dans ton compte et te donne son lien. Tape alors `/telephone` suivi
de ce lien. L’iPhone relève les nouvelles quand il veut : compte quelques minutes, parfois une heure. Pour arrêter :
`/telephone non`.

### Ce qu’il lit, ce qu’il envoie

Il n’envoie rien sur Internet et n’appelle pas Claude : il ne consomme pas ta limite. La seule exception est `dictee`, qui
ajoute une phrase à chacun de tes messages. Il lit la discussion ouverte, la liste de tes discussions en cours et le
fichier ci-dessus. Tes réglages et tes chiffres restent sur ton ordinateur.

Avec `/telephone`, et seulement alors, il écrit dans ton widget, privé, sur ton compte Claude : si Claude travaille, depuis
quand, le temps de travail du jour, le nombre de bébés et les couleurs. Jamais un nom, un message ni un fichier.

Sous Windows, les bruitages et la lecture à voix haute passent par les outils de Windows (`powershell.exe`). Il a surtout
été essayé sous Windows : ailleurs, un souci est possible, dis-le dans les *issues*.

## English

A tiny Claude lives above your prompt, in the Code tab of Claude Desktop. It walks up to read your messages, works when
Claude works, finds something to do while waiting, and every conversation gets its own animated scenery.

![Six Claudes: magician, reader, pirate, angry at the keyboard, with an ice cream, on a flying carpet](docs/claude.png)

![The scenery of the themes](docs/themes.png)

**What’s inside**

- **39 animated themes**, plus one you build yourself. Each project keeps its own, and the blur is adjustable.
- **Claude**: 38 gadgets, 76 poses, 5 temperaments (normal, violent, kind, giggly, calm). Grab it, throw it, or
  right-click it.
- **A wardrobe**: 97 accessories, 20 outfits, 11 finishes, colours, and the bulb on its antenna.
- **Its little ones**: one per side conversation, showing how it’s going. They don’t speak. Click one to open its conversation.
- **Gauges along the right edge**: session and weekly limits, context, tokens, estimated cost, timer, to-do list…
  pick among 21, with a summary of your day.
- **Goals**: the more time you spend together, the more toys, outfits and games it brings out. Themes and temperaments
  are there from the start, and one button unlocks everything if you’d rather not play. Three small challenges arrive
  every Monday, and skipping them costs nothing.
- **Mini-games** and sound effects.
- All of it in English or French, following your computer.

![Four little scenes between Claude and a baby: the pie, the saucer, the rocket, the balloon](docs/scenes.png)

### Install by hand

You need a recent version of Claude Desktop or Claude Code.

**This repository is private**: you must first be invited to it on GitHub and accept, then have GitHub set up on your
computer: an SSH key, or `gh auth login` followed by `gh auth setup-git`. The install never asks for a password: without
this, it fails.

**In the app**: the “+” next to the prompt → *Plugins* → *Add marketplace*, type `Matetos/code-companion`, then add
*code-companion*.

**In a terminal**, inside Claude Code:

```
/plugin install code-companion --marketplace Matetos/code-companion
```

Answer `y` to add the marketplace, then press Enter to install it everywhere. Or, without opening Claude Code:

```
claude plugin install code-companion --marketplace Matetos/code-companion
```

Conversations that are already open only change once you have fully quit the app and opened it again.

### Use

| Command | What it does |
| --- | --- |
| `/ambiance` | Pick the theme for this conversation, this project or everything |
| `/bot-settings` | Size, temperament, sounds, what is shown, language |
| `/minigames` | Open or close the mini-games |
| `/read-aloud` | Read the last answer aloud, or stop |
| `/phone-widget` | Show on your iPhone whether Claude is working |
| `/bot-backup` | Back up your settings and goals to a file; `/bot-backup restore` to bring them back |
| `/welcome-bot` | See the welcome again |
| `/bot-checkup` | If something looks wrong: what works, and what to do |

Or simply right-click Claude. The first time, it introduces itself and lets you pick its colour, temperament and
scenery; `/welcome-bot` does it again. **Too lively?** `/bot-settings` can make it calmer, smaller, silent, or hide it.

**Your projects** are named after their folder. To name them yourself, create `.claude/code-companion.json` in your home
folder, as in the example above: `nom` is the name, `ambiance` the theme, `motif` what to look for in the folder’s name.
With `"dictee": true`, Claude is told that your messages are dictated and may hold misheard words.

**Moving to another computer.** `/bot-backup` writes an `code-companion-….json` file to Downloads. Put it in the same folder
on the other computer, then type `/bot-backup restore`. Your goals are added to the ones there, nothing is lost. It holds
the names of your projects, so keep it to yourself.

**On your iPhone.** A widget can show Claude at work with its babies. Tell Claude: “Make me the iPhone widget from the
`telephone` folder of the code-companion mod”. It creates the widget in your account and gives you its link. Then type
`/phone-widget` followed by that link. The iPhone picks up news when it chooses: allow a few minutes, sometimes an hour.
To stop: `/phone-widget off`.

### What it reads, what it sends

It sends nothing over the Internet and never calls Claude, so it does not use up your limit. The one exception is
`dictee`, which adds a sentence to each of your messages. It reads the open conversation, the list of your running
conversations and the file above. Your settings and figures stay on your computer.

With `/phone-widget`, and only then, it writes to your own private widget, in your Claude account: whether Claude is
working, since when, today’s working time, the number of babies and the colors. Never a name, a message or a file.

On Windows, sounds and reading aloud go through Windows’ own tools (`powershell.exe`). It has mostly been tried on
Windows: if something is off elsewhere, please open an issue.

---

[MIT](LICENSE). Un projet de fan, sans lien avec Anthropic. / A fan project, not affiliated with Anthropic.

## Instructions for Claude

For the Claude that was asked to install this mod. Answer in the person’s own language, in plain words.

1. **Say what it is, and get a yes.** Code Companion is a plugin that draws a small animated Claude, scenery and gauges in
   the Code tab. It is code that runs inside the app. If the person only pasted the link, ask before installing.
2. **Be on their computer.** This needs a local session of the Code tab or a terminal. In a cloud session or a plain chat,
   stop and tell them to paste the link in the Code tab.
3. **Install it.** `/plugin` does not work in the Code tab: use the command line. `claude` may not be on the PATH there;
   `CLAUDE_CODE_EXECPATH` holds its location. In Bash:

   ```
   "${CLAUDE_CODE_EXECPATH:-claude}" plugin install code-companion --marketplace https://github.com/Matetos/code-companion.git
   ```

   In PowerShell:

   ```
   $c = if ($env:CLAUDE_CODE_EXECPATH) { $env:CLAUDE_CODE_EXECPATH } else { 'claude' }; & $c plugin install code-companion --marketplace https://github.com/Matetos/code-companion.git
   ```

4. **If GitHub refuses** (not found, authentication failed), the repository is private. The person must have accepted the
   invitation in their GitHub e-mail, then sign in once on this computer. `git ls-remote
   https://github.com/Matetos/code-companion.git` opens GitHub’s sign-in window where Git for Windows is installed;
   elsewhere, `gh auth login` then `gh auth setup-git`, which they run themselves. Never ask for a password or a token in
   the chat. Then do step 3 again. If `git` itself is missing, offer to help them install it from git-scm.com.
5. **Check.** `"${CLAUDE_CODE_EXECPATH:-claude}" plugin list` must show `code-companion`, enabled. If the command is unknown
   or the version is refused, they need to update Claude Desktop.
6. **Finish.** Tell them to open a new conversation in the Code tab: the small Claude introduces itself above the prompt. If
   nothing shows, quit the app completely, open it again, then type `/diagnostic`, which says what is wrong. A right-click
   on the small Claude opens its menu.

To update: `plugin marketplace update code-companion`, then `plugin update code-companion@code-companion`. To remove:
`plugin uninstall code-companion@code-companion`. Same command line as in step 3.

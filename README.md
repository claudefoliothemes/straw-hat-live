# Straw Hat Live

A live theme for the Claude Code desktop app: the open sea near sunset, with Luffy on the bow of a ship and his rubber arms stretched across the window.

![A flat cartoon of the sea near sunset from the deck of a wooden sailing ship: a grinning boy in a straw hat, a red vest, and blue shorts stands on the bow rail with one very long arm stretched across the whole picture to grip a mast and the other stretched up in a punch](assets/preview.gif)

> **Unofficial fan theme.** This is fan art of Luffy from One Piece, drawn from scratch. It is not made by, endorsed by, or affiliated with Eiichiro Oda, Shueisha, or Toei Animation. He is the only character in it, and nothing else from the series is: no other crew, no ship from the story, no emblem, no logo, no lettering, no sound.

## What it does

- **The sea.** A warm sky near sunset, big piled clouds, rolling waves, a few gulls, and a small island with one palm, seen from the deck of a plain wooden sailing ship.
- **Luffy.** He stands on the bow rail in his straw hat, red vest, and blue shorts, with a big grin.
- **The long arm.** One rubber arm stretches all the way across the window, behind the chat, to grip the mast. It sags and bounces a little.
- **The free arm.** Move the pointer and its fist drifts toward it, stretching as it goes, then eases back when the pointer leaves.
- **Press for a punch.** The fist winds back, shoots out to where you pressed with a small star, and snaps back with a wobble. Now and then he throws a couple by himself.
- **The deck.** The mast with its sail furled and a plain red flag, a barrel, and a big piece of meat on the bone on a crate.
- **Sound** is off until you turn it on: waves and gulls.
- **Where things sit.** The scene is dimmed behind your chat and behind the sidebar, so text stays easy to read.

Use dark mode.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install straw-hat-live --marketplace claudefoliothemes/straw-hat-live
```

From a shell:

```
claude plugin install straw-hat-live --marketplace claudefoliothemes/straw-hat-live
```

In the desktop app, click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `claudefoliothemes/straw-hat-live`, then **Add plugin**. Restart the app if the theme does not show straight away.

To remove it:

```
claude plugin uninstall straw-hat-live
```

## What is in it

| File | What it does |
| --- | --- |
| `hooks/shader.ts` | The whole moving scene, drawn by your graphics card |
| `hooks/scene.js` | A simpler picture of it, for machines where shaders do not play |
| `hooks/register.tsx` | Sets the colors, the backdrop, and the sound |
| `hooks/make-colors.js` | Builds the full color set from a few base colors |

The theme runs no commands and makes no network calls.

## More themes

This one stands on its own. The ClaudeFolio collection of original themes is at [claudefolio.com/themes](https://claudefolio.com/themes).

## License

The code is MIT licensed. The license covers the code and the drawing; it grants nothing in the series, its characters, its name, or its brands, which belong to their owners.

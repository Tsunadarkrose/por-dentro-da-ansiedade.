# Inside anxiety

[Português](README.md) · **English** · [Español](README.es.md)

A 3D journey through the head of someone who lives with anxiety. You scroll, enter the head and go down four levels: the thought, the body, what we do and the alarm deep inside. On the way back, the camera passes through the same places, now calm, and each problem gets its part of the solution. Ten illustrations with real volume are joined by tunnels in a single path.

It is for people who want to understand what they feel, and for psychologists who want a simple way to explain anxiety.

> The people behind this project are not psychologists. It is an open, non-profit project built from public health material. It explains. It does not diagnose, and it **does not replace care**.

## Open it

Nothing to install. In the folder with the files:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000`. The microphone only works on `localhost` or on an HTTPS site.

## How to use it

| What | What it does |
| --- | --- |
| Scroll, or the ← and → keys | Moves through the levels |
| Mouse, or drag a finger | Gently turns the scene, and nearby threads make room and glow |
| P key | Pauses and resumes motion |
| I key | Shows frames per second and the mode in use, for when something stutters |
| Speak (or hold a finger, or key 1) | The knots among the thoughts come loose, the leg settles little by little, the running on the track loses its hurry and the alarm pulses more slowly. If the voice stops, the scene stays as it is and returns very slowly |
| Speak louder (or double tap, or key 2) | The scene opens up and the light grows |
| Clap (or tap once, or key 3) | A wave of light passes. On the track, another way appears for a moment |
| Help | Contacts by country, sound, motion and sources |

It is a single screen. Voice needs one press to turn on, because browsers require it. Sound is analysed on your device, and nothing is recorded or sent. At the opening, the first words spoken lead into the head. After that, only scrolling moves the journey. The button at the side shows what you can do in each scene. Reactions grow gradually and have a minimum gap between them, so nothing flashes or startles.

## Accessibility and privacy

- **Motion:** Help lets you choose still, gentle or full. The site respects the device's reduced-motion setting. With motion off, all the content is still there, and a button appears to turn motion on.
- **Keyboard and screen readers:** everything works without a mouse, and the text is real text, outside the images.
- **Phones:** the scene fills the screen, in portrait or landscape. Points of light fixed to the illustration open the texts in a sheet, while the camera stays still. "Explore this scene" shows the same texts as a list.
- **Slow devices:** the page lowers sharpness and then some effects, without dropping the 3D.
- **Devices without 3D:** a flat drawing appears, with the same content.
- **Microphone:** optional, and on only after the person presses the button, which turns gold while listening. The site only measures sound, on the device itself. It does not recognise words, record, send anything or tell people how they feel.
- **Data:** there is no sign-up and no usage tracking. Language, country and motion are kept only in the browser. The page loads its typefaces from Google Fonts.
- **Country:** suggested only when the browser gives a region, and it can be changed in Help.

## Files

| File | What is in it |
| --- | --- |
| `textos.js` | All the text, in three languages |
| `dados.js` | Help contacts by country, and sources |
| `mundo.js` | The 3D journey: the ten illustrations in layers with volume, the camera and the light, in WebGL, with no library |
| `cena3d.js` | Backup: the illustrations in relief, one at a time, if the journey does not load |
| `cena.js` | The same scenes as flat drawings, for devices without WebGL |
| `imagens.js` | The images used by the backup |
| `imagens/camadas` | Each illustration split into parts, with height maps |
| `ouvido.js` | Tells a clap, a louder voice and speech apart |
| `app.js` | Scrolling, reactions, breathing and panel |
| `PROMPTS.md` | The order of the illustrations and how to replace one (in Portuguese) |

## Contributing

- **Health text:** every claim needs a reliable source, ideally more than one.
- **Help contact:** add one only after reading it on the official page. Country and language are separate.
- **New language:** copy a whole block of `textos.js` and translate it.

## License

The code, the text and the illustrations are under the [MIT license](LICENSE): you can view, copy, change and use them, keeping the license notice. If you adapt the content, please also keep the notice that it does not replace care.

Sources are at the end of the page and in `dados.js`. The idea of a scroll journey and a scene that listens came from [Eyeverse](https://github.com/YildizDikme/eyeverse) by Yıldız Dikme. None of its code was used.

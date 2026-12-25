# Inside anxiety

[Português](README.md) · **English** · [Español](README.es.md)

A 3D journey through the head of someone who lives with anxiety. You scroll, enter the head and go down four levels: the thoughts, the body, the cycle and the alarm deep inside. On the way back, the camera passes through the same places at another rhythm. Each scene shows one sentence and numbered circles that open short explanations, and three of them offer a brief practice. Ten illustrations with real volume are joined by tunnels in a single path.

It is for people who want to understand what they feel, and for psychologists who want a simple way to explain anxiety.

> An independent educational experience. It does not offer diagnosis, treatment or emergency care. We are not psychologists. The project is open, non-profit, and **does not replace care**.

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
| Speak (or hold a finger, or key 1) | Among the thoughts, the knots come loose one by one, on the way in and on the way back. In the other scenes on the way in the response is small, and on the way back the leg finds another rhythm. In silence, everything stays as it is. On phones, the knots only open with a human voice: noise, taps and gestures don't open them, and anyone not using the microphone has the "Loosen a knot" button |
| Speak louder (or double tap, or key 2) | Among the thoughts, the threads tighten a little and the knot loosens more slowly. In the other scenes the light grows, except at the alarm |
| Clap (or tap once, or key 3) | A wave of light passes. A tap also loosens the knot you touch, lights a part of the cycle or opens the other way |
| Numbered circles, or "Explore this scene" | Open the explanations and the three practices, with the camera still |
| Help | Contacts by country, sound, motion and sources |

It is a single screen. Voice needs one press to turn on, because browsers require it. Sound is analysed on your device, and nothing is recorded or sent. At the opening, the first words spoken lead into the head, and any scroll or touch gives back control. After that, only the person moves the journey. The button at the side shows what you can do in each scene. Reactions grow gradually and have a minimum gap between them, so nothing flashes or startles.

## Accessibility and privacy

- **Motion:** Help lets you choose still, gentle or full. The site respects the device's reduced-motion setting. With motion off, all the content is still there, and a button appears to turn motion on.
- **Keyboard and screen readers:** everything works without a mouse, and the text is real text, outside the images.
- **Reading:** each scene shows only one sentence. The texts live in numbered circles fixed to the illustration: you open 1, go on to 2 and, at the last one, move to the next scene. The camera stays still while you read. In the knots scene, circle 1 gathers the doubts of someone who lives with anxiety. "Explore this scene" shows the same texts as a list.
- **Phones:** the scene fills the screen, in portrait or landscape. Spreading two fingers goes deeper and closing them goes back. Scrolling with one finger or holding the + and − buttons works too. The page stays locked during the journey, and in an open text the pinch only enlarges the letters. The 3D sharpness adapts to the strength of the device, and only what can be seen is drawn.
- **Practices:** short invitations, with a silent demonstration that only starts when the person taps. With motion off, the image stays still.
- **Ambient sound:** the site is silent. The code is ready for an original or licensed file, in `SOM_AMBIENTE`, in `dados.js`. Without a file, the control does not appear.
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
| `imagens/praticas` | The images for the three practices |
| `ouvido.js` | Tells a clap, a louder voice and speech apart |
| `app.js` | Scrolling, reactions, practices and panel |
| `PROMPTS.md` | The order of the illustrations and how to replace one (in Portuguese) |

## Contributing

- **Health text:** every claim needs a reliable source, ideally more than one.
- **Help contact:** add one only after reading it on the official page. Country and language are separate.
- **New language:** copy a whole block of `textos.js` and translate it.

## License

The code, the text and the illustrations are under the [MIT license](LICENSE): you can view, copy, change and use them, keeping the license notice. If you adapt the content, please also keep the notice that it does not replace care.

Sources are at the end of the page and in `dados.js`. The idea of a scroll journey and a scene that listens came from [Eyeverse](https://github.com/YildizDikme/eyeverse) by Yıldız Dikme. None of its code was used.

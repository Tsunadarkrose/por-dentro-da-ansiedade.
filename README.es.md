# Por dentro de la ansiedad

[Português](README.md) · [English](README.en.md) · **Español**

Un viaje en 3D por la cabeza de alguien que vive con ansiedad. La persona se desplaza por la página, entra en la cabeza y baja cuatro niveles: el pensamiento, el cuerpo, lo que hacemos y la alarma en el fondo. A la vuelta, la cámara pasa por los mismos lugares, ahora en calma, y cada problema recibe su parte de la solución. Son diez ilustraciones con volumen, unidas por túneles en un solo camino.

Sirve para quien quiere entender lo que siente y para psicólogos que quieran una forma sencilla de explicar la ansiedad.

> Quienes hicieron este proyecto no son psicólogos. Es un proyecto abierto, sin fines de lucro, hecho a partir de material público de salud. Explica, no da diagnóstico y **no reemplaza la atención profesional**.

## Abrir

No hay que instalar nada. En la carpeta con los archivos:

```sh
python3 -m http.server 8000
```

Después abre `http://localhost:8000`. El micrófono solo funciona en `localhost` o en un sitio con HTTPS.

## Cómo usarlo

| Qué | Qué hace |
| --- | --- |
| Desplazarse, o las teclas ← y → | Avanza por los niveles |
| Ratón, o arrastrar el dedo | Gira un poco la escena, y los hilos cercanos abren espacio y brillan |
| Tecla P | Pausa y reanuda el movimiento |
| Tecla I | Muestra los cuadros por segundo y el modo en uso, para cuando algo se trabe |
| Hablar (o mantener el dedo, o la tecla 1) | Los nudos de los pensamientos se sueltan, la pierna se calma poco a poco, la carrera en la pista pierde la prisa y la alarma late más despacio. Si la voz para, la escena queda como está y vuelve muy despacio |
| Hablar más fuerte (o dos toques, o la tecla 2) | La escena se abre y la luz crece |
| Dar una palmada (o un toque, o la tecla 3) | Pasa una onda de luz. En la pista, aparece otro camino por un instante |
| Ayuda | Contactos por país, sonido, movimiento y fuentes |

Es una sola pantalla. La voz necesita un toque para activarse, porque el navegador lo exige. El sonido se analiza en tu aparato, y no se graba ni se envía nada. Al inicio, lo primero que se diga ya lleva adentro de la cabeza. Después, solo el desplazamiento mueve el viaje. El botón del lado muestra qué se puede hacer en cada escena. Las reacciones crecen poco a poco y tienen un intervalo mínimo entre ellas, para no parpadear ni asustar.

## Accesibilidad y privacidad

- **Movimiento:** en Ayuda se puede elegir quieto, suave o completo. El sitio respeta la preferencia del aparato por menos movimiento. Quieto, el contenido sigue completo y aparece un botón para activar el movimiento.
- **Teclado y lector de pantalla:** todo funciona sin ratón, y los textos son texto de verdad, fuera de las imágenes.
- **Celular:** la escena ocupa toda la pantalla, en vertical o en horizontal. Los puntos de luz fijos en la ilustración abren los textos en una hoja, con la cámara quieta. "Explorar esta escena" muestra los mismos textos en una lista.
- **Aparato lento:** la página baja la nitidez y después algunos efectos, sin quitar el 3D.
- **Aparato sin 3D:** aparece un dibujo plano, con el mismo contenido.
- **Micrófono:** es opcional y solo se enciende cuando la persona toca el botón, que queda dorado mientras escucha. El sitio solo mide el sonido, en el propio aparato. No reconoce palabras, no graba, no envía y no dice cómo se siente la persona.
- **Datos:** no hay registro ni medición de uso. Idioma, país y movimiento se guardan solo en el navegador. La página carga las letras desde Google Fonts.
- **País:** solo se sugiere cuando el navegador indica la región, y se puede cambiar en Ayuda.

## Archivos

| Archivo | Qué contiene |
| --- | --- |
| `textos.js` | Todo el texto, en tres idiomas |
| `dados.js` | Contactos de ayuda por país y fuentes |
| `mundo.js` | El viaje en 3D: las diez ilustraciones en capas con volumen, la cámara y la luz, en WebGL, sin biblioteca |
| `cena3d.js` | Reserva: las ilustraciones en relieve, una por vez, si el viaje no carga |
| `cena.js` | Las mismas escenas en dibujo plano, para aparatos sin WebGL |
| `imagens.js` | Las imágenes que usa la reserva |
| `imagens/camadas` | Cada ilustración separada en partes, con los mapas de altura |
| `ouvido.js` | Distingue palmada, voz alta y habla |
| `app.js` | Desplazamiento, reacciones, respiración y panel |
| `PROMPTS.md` | El orden de las ilustraciones y cómo cambiar una (en portugués) |

## Contribuir

- **Texto de salud:** cada afirmación necesita una fuente fiable, mejor si son varias.
- **Contacto de ayuda:** solo entra después de leerlo en la página oficial. El país puede no coincidir con el idioma.
- **Idioma nuevo:** copia un bloque entero de `textos.js` y tradúcelo.

## Licencia

El código, los textos y las ilustraciones están bajo la [licencia MIT](LICENSE): se pueden ver, copiar, cambiar y usar, manteniendo el aviso de la licencia. Si adaptas el contenido, mantén también el aviso de que no reemplaza la atención profesional.

Las fuentes están al final de la página y en `dados.js`. La idea del viaje y de la escena que escucha vino de [Eyeverse](https://github.com/YildizDikme/eyeverse), de Yıldız Dikme. No se usó nada de su código.

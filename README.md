# web-osu-mania

Un juego tipo **osu!mania (4K)** que corre directamente en el navegador. Elige una canción, ajusta las opciones y juega.

**Jugar:** abre `index.html` con Live Server (VS Code) o directamente desde [GitHub Pages](https://diegolima0.github.io/web-osu-mania/).

---

## Controles y Jugabilidad

- **Teclas por defecto:** **D F J K** (totalmente configurables en la pantalla de ajustes).
- **Pausa / Reanudar:** Tecla `Esc`.
- **Cuenta atrás de despausa:** Al reanudar una partida pausada, se muestra una cuenta regresiva de 3 segundos (3, 2, 1) con vista al campo congelado para que puedas colocar y probar los dedos en el teclado antes de que la música y las notas continúen.
- **Cambio de velocidad en partida:** `F3` (bajar velocidad) / `F4` (subir velocidad), idéntico a osu!mania.
- **Navegación en el menú:** Flechas `▲` / `▼` o `◀` / `▶`, rueda del mouse, o teclas `Re Pág` / `Av Pág` para pasar entre páginas del carrusel.
- **Vista previa de canciones:** Botón `▶` / `⏸` directo en cada tarjeta de canción (estilo osu!) o en la barra inferior del reproductor.
- **Control de volumen con protección:** El volumen inicia en 2% con una advertencia de seguridad para evitar saltos bruscos de volumen en la primera interacción.

---

## Ajustes y Opciones

Velocidad de caída, volumen de música, volumen de efectos (hitsounds), oscurecer fondo (Background Dim), opacidad del campo, offset de audio (ms), video de fondo y offset de video por canción (activables cuando la canción tiene video), dirección de caída (hacia abajo o hacia arriba) y reasignación de teclas. Todo se guarda automáticamente en el navegador (`localStorage`).

- **Scroll Velocity (SV):** Soporta cambios dinámicos de velocidad de caída (`[TimingPoints]` heredados y cambios de BPM) igual que en osu!mania.
- **Agregar video a cualquier canción:** Aunque una canción originalmente no tenga video, puedes colocar un archivo `video.mp4` en su carpeta (o registrarlo con `video:` en `songs.js`) y sincronizarlo con **Offset video** desde la pantalla de ajustes.

---

## Puntuación

Sigue las reglas oficiales de **osu!mania (ScoreV1)**:
- Máximo **1.000.000 de puntos** (500.000 puntos base + 500.000 puntos de bono que se reinician al cometer un Miss).
- Niveles de precisión: **MAX**, **300**, **200**, **100**, **50** y **Miss**.
- Las notas largas (LN) evalúan tanto la precisión al presionar la cabeza como al soltar la cola (con ticks de combo mientras se mantienen presionadas, igual que en osu!mania).
- Gráficos de juicio animados posicionados por encima del contador de combo para óptima visibilidad.

---

## Efectos Especiales y Percusión (Hitsounds)

El motor cuenta con un sistema dinámico de **Hitsounds**:
- Lee los eventos de sonido asignados a cada nota en los archivos `.osu`.
- Reproduce muestras de percusión personalizadas (`tom1`, `clap`, `Hat Close`, sintetizadores, etc.) con Web Audio API en tiempo real y volumen proporcional.
- En notas estándar, aplica el sonido base (`soft-hitnormal.wav`) o las adiciones clásicas de osu! (`whistle`, `finish`, `clap`).

---

## Agregar y Validar Canciones

El proyecto incluye una herramienta de validación automática:

```powershell
node check-songs.mjs
```

1. Copia la carpeta descargada del mapa al proyecto.
2. Ejecuta `node check-songs.mjs` en tu terminal. El script comprobará:
   - Que los archivos de audio y fondo existan.
   - Que los videos estén en formato `.mp4` (alerta si hay videos `.avi` que requieran conversión).
   - Filtra y extrae automáticamente las **dificultades Mania 4K** (descartando Standard, Taiko, Catch o 7K).
   - Genera el bloque de código listo para copiar y pegar en `songs.js`.

---

## Créditos de las canciones

1. **"Young Girl A" (少女A)**
   - **Artista:** (siinamota) / Powapowa-P (椎名もた)
   - **Mapeador:** [GerCoss](https://osu.ppy.sh/beatmapsets/1703931#mania/3481646)
   - **Dificultades:** Normal, Your voice is...
   - **Recursos:** Audio original e ilustración oficial.

2. **"NIGHT DANCER (Cut Ver.)"**
   - **Artista:** imase
   - **Mapeador:** [Slowpoke104](https://osu.ppy.sh/beatmapsets/2597490#mania/6182181)
   - **Dificultades:** Shark's Easy, Flyer's Beginner, MiuOtter's Normal, Dereck's Hard, Insane, Marlboro
   - **Recursos:** Audio oficial e ilustración de portada.

3. **"Hai Yorokonde" (はい よろこんで)**
   - **Artista:** Kocchi no Kento (こっちのけんと)
   - **Mapeador:** [Nicknem_](https://osu.ppy.sh/beatmapsets/2206788#mania/4673449)
   - **Dificultades:** Sava's Normal, Hard, My Pleasure
   - **Recursos:** Video musical oficial animado (MP4) y audio oficial.

4. **"Dubidubidu (Cut Ver.)"**
   - **Artista:** Christell (Christell Rodríguez)
   - **Mapeador:** [Kibitz](https://osu.ppy.sh/beatmapsets/2105540#mania/4417924)
   - **Dificultades:** catJAM, Hard Jam, Insane Jam, Moca's Advanced Jam, Normal Jam
   - **Recursos:** Audio original y fondo catJAM.

5. **"World's Smallest Violin"**
   - **Artista:** AJR
   - **Mapeador:** [Carpihat](https://osu.ppy.sh/beatmapsets/2168512#mania/4575684)
   - **Dificultades:** YuEast's Hard, Magnificent World of the Violin
   - **Recursos:** Audio original y fondo Mr. Krabs.

6. **"Static"**
   - **Artista:** FLAVOR FOLEY
   - **Mapeador:** [Monoseul](https://osu.ppy.sh/beatmapsets/2383590#mania/5153607)
   - **Dificultades:** It's Easy!, It's Normal!, It's Johno's Hard!, It's Insane!, It's me!
   - **Recursos:** Video oficial y audio original.

7. **"Serenade (TV Size)" (セレナーデ)**
   - **Artista:** natori (なとり)
   - **Mapeador:** [kekou](https://osu.ppy.sh/beatmapsets/2497243#mania/5490731)
   - **Dificultad:** Insane
   - **Recursos:** Video oficial animado (convertido a MP4), audio oficial e ilustración de portada.

8. **"Connect (TV Size)" (コネクト)**
   - **Artista:** ClariS
   - **Mapeador:** [AnatharaX](https://osu.ppy.sh/beatmapsets/2057392#mania/4299424)
   - **Dificultades:** Beginnings, Einen's Normal, Hard
   - **Recursos:** Video de fondo (MP4), audio oficial e ilustración de portada.

9. **"Cubibibibism"**
   - **Artista:** Sasuke Haraguchi
   - **Mapeador:** [ManuzZ](https://osu.ppy.sh/beatmapsets/2243667#mania/4769410)
   - **Dificultades:** INTERNET ANGEL, OVERDOSE (SV)
   - **Recursos:** Video musical de fondo (MP4), audio oficial e ilustración.

10. **"Cherry Pop feat. Hatsune Miku" (チェリーポップ)**
    - **Artista:** DECO*27 feat. 初音ミク
    - **Mapeador:** [DenYi](https://osu.ppy.sh/beatmapsets/2416410#mania/5252796)
    - **Dificultades:** EASY?, ArtZone's NORMAL?, HARD?, SUKI SUKI?
    - **Recursos:** Video oficial (convertido a MP4), audio oficial y fondos por dificultad (`BG.jpg` / `BG2.jpg`).

11. **"Houkago Mermaid" (放課後マーメイド)**
    - **Artista:** Shigure Ui (しぐれうい)
    - **Mapeador:** [Ainer](https://osu.ppy.sh/beatmapsets/2551742#mania/5661343)
    - **Dificultades:** The Title is After School Mermaid
    - **Recursos:** MV original y audio oficial.

12. **"Wishing Umbrella"**
    - **Artista:** Shigure Ui (しぐれうい)
    - **Mapeador:** [Gsuncraft](https://osu.ppy.sh/beatmapsets/2563159#mania/5878157)
    - **Dificultades:** Insane, AelSan's Umbrella and You Daisuki
    - **Recursos:** Video musical original y fondo por Gsuncraft.

13. **"Shinkakei Sketch" (シンカケイ・スケッチ)**
    - **Artista:** Shigure Ui (しぐれうい)
    - **Mapeador:** [[GB]AelSan](https://osu.ppy.sh/beatmapsets/1809475#mania/3711737)
    - **Dificultades:** kira-kira days (Collab with Hylotl)
    - **Recursos:** Audio oficial e ilustración oficial.

14. **"Catcher in the Ui"**
    - **Artista:** Shigure Ui (しぐれうい)
    - **Mapeador:** [Karin-](https://osu.ppy.sh/beatmapsets/2274474#mania/4847385)
    - **Dificultades:** Waiting in the Wheat Field | Toko's Hard, Catch Ui or Lose Her Forever! | Insane
    - **Recursos:** Video oficial animado (MP4), audio oficial y set completo de percusión/hitsounds personalizados.

15. **"God-ish" (神っぽいな)**
    - **Artista:** Inuyama Tamaki x Shigure Ui (犬山たまき×しぐれうい)
    - **Mapeador:** [Reihynn](https://osu.ppy.sh/beatmapsets/1913012#mania/3946162)
    - **Dificultades:** SV God, Ainer's LN God, 2nil's Rice God
    - **Recursos:** Video de fondo (MP4), audio oficial y fondos distintos por dificultad (`godish.jpg`, `tamaki-god.jpg`, `ui-god.jpg`).

16. **"adrenaline!!!"**
    - **Artista:** Shigure Ui & Oozora Subaru (しぐれうい & 大空スバル)
    - **Mapeador:** [Ainer](https://osu.ppy.sh/beatmapsets/1573387#mania/3212586)
    - **Dificultades:** Syma's charge!!!, rush!!!
    - **Recursos:** Video de fondo (MP4), audio oficial e ilustración.

17. **"UNA ALARM"**
    - **Artista:** Maro Note (feat. Otomachi Una)
    - **Mapeador:** [Karin-](https://osu.ppy.sh/beatmapsets/2543663#mania/5633120)
    - **Dificultades:** How to wake up (Advanced, Another, Hyper, Intermediate method)
    - **Recursos:** Video oficial y audio.

18. **"Idol" (アイドル)**
    - **Artista:** YOASOBI
    - **Mapeador:** [Akasha-](https://osu.ppy.sh/beatmapsets/1982752#mania/4117650)
    - **Dificultades:** Easy, Normal, CS' Hard, CS' Insane, (L)ove (I)n (E)ternity
    - **Recursos:** Video oficial (Oshi no Ko / Doga Kobo), fondos BG1 a BG5 por dificultad y hitsounds personalizados.

---

## Créditos del juego y recursos

- **Skin:** Cirno-V2.0 — autor: **Blulletgun** (elementos de juicio, combo y notas).
- **osu!:** Propiedad de ppy Pty Ltd (Dean Herbert). Este proyecto es una recreación experimental web para la comunidad sin fines de lucro.
- **Aviso legal y retiro de contenido:** La música, los videos, los mapas y las imágenes son propiedad intelectual de sus respectivos artistas y creadores, utilizándose aquí únicamente con fines de demostración y aprendizaje. Si eres el autor o titular de los derechos de cualquier contenido incluido aquí y deseas su retiro o modificación, por favor abre un *Issue* en este repositorio y se eliminará de inmediato.

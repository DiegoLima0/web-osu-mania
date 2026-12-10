import fs from 'fs';
import path from 'path';
import { SONGS } from './songs.js';
import { parseOsu } from './js/parser.js';

const ROOT_DIR = process.cwd();
const EXCLUDE_DIRS = new Set(['.git', 'js', 'skin', 'node_modules', '.gemini']);

console.log('============================================================');
console.log('🎵 VALIDADOR DE CANCIONES - WEB OSU MANIA');
console.log('============================================================\n');

// 1. Validar canciones actualmente registradas en songs.js
console.log(`📋 1. Verificando canciones registradas en songs.js (${SONGS.length} canciones)...\n`);

let registeredErrors = 0;
const registeredFolderSet = new Set();

for (let i = 0; i < SONGS.length; i++) {
  const s = SONGS[i];
  registeredFolderSet.add(s.folder);
  const prefix = `[${i + 1}/${SONGS.length}] ${s.title}`;
  const issues = [];

  const folderPath = path.join(ROOT_DIR, s.folder);
  if (!fs.existsSync(folderPath)) {
    issues.push(`❌ La carpeta "${s.folder}" no existe en el disco.`);
    registeredErrors++;
    console.log(`❌ ${prefix}\n   ` + issues.join('\n   '));
    continue;
  }

  const diskFiles = fs.readdirSync(folderPath);
  const diskSet = new Set(diskFiles);

  for (const df of diskFiles) {
    if (/\.(avi|mkv|flv)$/i.test(df)) {
      issues.push(`⚠️ Hay un video no compatible sobrante en la carpeta: "${df}" (conviértelo o elimínalo).`);
    }
  }

  // Verificar audio
  if (!s.audio) {
    issues.push(`❌ Falta definir el archivo de audio en songs.js`);
  } else {
    const audioPath = path.join(folderPath, s.audio);
    if (!diskSet.has(s.audio)) {
      issues.push(`❌ El archivo de audio "${s.audio}" no existe o no coincide en mayúsculas/minúsculas.`);
    } else {
      const ext = path.extname(s.audio).toLowerCase();
      if (!['.mp3', '.ogg', '.wav'].includes(ext)) {
        issues.push(`⚠️ El formato de audio "${ext}" puede no ser compatible con todos los navegadores.`);
      }
      if (!fs.existsSync(audioPath)) issues.push(`❌ No se puede leer "${s.audio}".`);
    }
  }

  // Verificar fondo
  if (!s.background) {
    issues.push(`❌ Falta definir la imagen de fondo en songs.js`);
  } else if (!diskSet.has(s.background)) {
    issues.push(`❌ La imagen de fondo "${s.background}" no existe o no coincide en mayúsculas/minúsculas.`);
  }

  // Verificar hitsound
  const hitsound = s.hitsound || 'soft-hitnormal.wav';
  if (!diskSet.has(hitsound)) {
    issues.push(`⚠️ No se encontró "${hitsound}" con ese nombre exacto (se recomienda tener sonido base).`);
  }

  // Verificar video (opcional)
  if (s.video) {
    const vidPath = path.join(folderPath, s.video);
    if (!diskSet.has(s.video)) {
      issues.push(`❌ El video configurado "${s.video}" no existe o no coincide en mayúsculas/minúsculas.`);
    } else {
      const ext = path.extname(s.video).toLowerCase();
      if (ext === '.avi' || ext === '.mkv' || ext === '.flv') {
        issues.push(`❌ Video en formato "${ext}": los navegadores no lo soportan. Conviértelo a .mp4 con HandBrake.`);
      }
      const sizeMB = fs.statSync(vidPath).size / (1024 * 1024);
      if (sizeMB > 95) {
        issues.push(`⚠️ El video pesa ${sizeMB.toFixed(1)} MB (límite de GitHub: 100 MB).`);
      }
    }
  } else {
    const foundMp4 = diskFiles.find((f) => /\.(mp4|webm)$/i.test(f));
    if (foundMp4) {
      const sizeMB = fs.statSync(path.join(folderPath, foundMp4)).size / (1024 * 1024);
      if (sizeMB > 95) {
        issues.push(`⚠️ Se detectó "${foundMp4}", pero pesa ${sizeMB.toFixed(1)} MB (límite de GitHub: 100 MB).`);
      } else if (foundMp4 !== 'video.mp4' && foundMp4 !== 'Video.mp4') {
        issues.push(`💡 Se detectó "${foundMp4}" sin registrar en songs.js. Renómbralo a "video.mp4" o añade: video: '${foundMp4}', en songs.js.`);
      } else {
        console.log(`   💡 "${s.title}" tiene "${foundMp4}" (se detectará automáticamente, o añade video: '${foundMp4}' en songs.js).`);
      }
    }
  }

  // Verificar dificultades (.osu)
  if (!s.charts || !s.charts.length) {
    issues.push(`❌ No tiene dificultades configuradas en "charts".`);
  } else {
    for (const c of s.charts) {
      const chartPath = path.join(folderPath, c);
      if (!diskSet.has(c)) {
        issues.push(`❌ No existe el mapa (o no coincide en mayúsculas/minúsculas): "${c}"`);
      } else {
        try {
          const text = fs.readFileSync(chartPath, 'utf8');
          const parsed = parseOsu(text);
          if (parsed.meta.mode !== 3) {
            issues.push(`⚠️ "${c}" no es osu!mania (Modo: ${parsed.meta.mode}). El juego lo ignorará.`);
          } else if (parsed.keys !== 4) {
            issues.push(`⚠️ "${c}" tiene ${parsed.keys} teclas (solo se soporta 4K). El juego lo ignorará.`);
          } else if (parsed.notes.length === 0) {
            issues.push(`❌ "${c}" tiene 0 notas (dificultad vacía / WIP). Quítala de songs.js para evitar errores al jugar.`);
          }
          if (parsed.meta.background && !diskSet.has(parsed.meta.background)) {
            issues.push(`⚠️ El fondo de la dificultad "${c}" ("${parsed.meta.background}") no existe en disco con ese nombre exacto.`);
          }
        } catch (e) {
          issues.push(`❌ Error al leer el mapa "${c}": ${e.message}`);
        }
      }
    }
  }

  if (issues.length) {
    registeredErrors += issues.length;
    console.log(`⚠️ ${prefix}`);
    issues.forEach((iss) => console.log(`   ${iss}`));
  } else {
    console.log(`✅ ${prefix} (${s.charts.length} dif. 4K${s.video ? ' · con video' : ''})`);
  }
}

console.log('\n------------------------------------------------------------');
console.log('🔍 2. Buscando carpetas nuevas en el proyecto (no registradas)...');
console.log('------------------------------------------------------------\n');

// 2. Buscar carpetas que tengan archivos .osu pero no estén en songs.js
const allEntries = fs.readdirSync(ROOT_DIR, { withFileTypes: true });
const songCandidateFolders = [];

for (const entry of allEntries) {
  if (!entry.isDirectory()) continue;
  if (EXCLUDE_DIRS.has(entry.name)) continue;
  if (registeredFolderSet.has(entry.name)) continue;

  const folderPath = path.join(ROOT_DIR, entry.name);
  const files = fs.readdirSync(folderPath);
  const osuFiles = files.filter((f) => f.toLowerCase().endsWith('.osu'));

  if (osuFiles.length > 0) {
    songCandidateFolders.push({ folderName: entry.name, folderPath, files, osuFiles });
  }
}

if (!songCandidateFolders.length) {
  console.log('✨ No se encontraron carpetas nuevas pendientes. ¡Todo está en orden!');
} else {
  console.log(`🎉 Se encontraron ${songCandidateFolders.length} carpeta(s) nueva(s) sin registrar:\n`);

  for (const cand of songCandidateFolders) {
    console.log(`📁 Carpeta detectada: "${cand.folderName}"`);

    // Analizar mapas .osu
    const valid4kCharts = [];
    const ignoredCharts = [];
    let detectedTitle = cand.folderName;
    let detectedArtist = 'Desconocido';
    let detectedMapper = 'Desconocido';

    for (const osuFile of cand.osuFiles) {
      try {
        const text = fs.readFileSync(path.join(cand.folderPath, osuFile), 'utf8');
        const parsed = parseOsu(text);
        if (parsed.meta.title) detectedTitle = parsed.meta.title;
        if (parsed.meta.artist) detectedArtist = parsed.meta.artist;
        if (parsed.meta.creator) detectedMapper = parsed.meta.creator;

        if (parsed.meta.mode === 3 && parsed.keys === 4) {
          if (parsed.notes.length > 0) {
            valid4kCharts.push({ file: osuFile, version: parsed.meta.version, notes: parsed.notes.length });
          } else {
            ignoredCharts.push({ file: osuFile, reason: '0 notas / WIP' });
          }
        } else {
          const modeName = parsed.meta.mode === 0 ? 'Standard' : parsed.meta.mode === 1 ? 'Taiko' : parsed.meta.mode === 2 ? 'Catch' : `Mania ${parsed.keys}K`;
          ignoredCharts.push({ file: osuFile, reason: modeName });
        }
      } catch {}
    }

    // Detectar audio
    const audioFiles = cand.files.filter((f) => /\.(mp3|ogg|wav)$/i.test(f) && !f.toLowerCase().includes('hit') && !f.toLowerCase().includes('clap') && !f.toLowerCase().includes('tom'));
    let bestAudio = audioFiles.find((f) => /^audio\.(mp3|ogg)$/i.test(f)) || audioFiles[0] || 'audio.mp3';

    // Detectar fondo
    const imageFiles = cand.files.filter((f) => /\.(jpg|jpeg|png)$/i.test(f));
    let bestBg = imageFiles.find((f) => /^background\.(jpg|png)$/i.test(f) || /^bg\.(jpg|png)$/i.test(f)) || imageFiles[0] || 'background.jpg';

    // Detectar video
    const videoFiles = cand.files.filter((f) => /\.(mp4|avi|mkv|flv|webm)$/i.test(f));
    let bestVideo = videoFiles.find((f) => /^video\.mp4$/i.test(f)) || videoFiles.find((f) => f.endsWith('.mp4')) || null;
    const aviVideo = videoFiles.find((f) => f.endsWith('.avi') || f.endsWith('.mkv'));

    // Detectar hitsounds
    const hasSoftHit = cand.files.some((f) => f.toLowerCase() === 'soft-hitnormal.wav');

    console.log(`   - Título: ${detectedTitle}`);
    console.log(`   - Artista: ${detectedArtist}`);
    console.log(`   - Mapper: ${detectedMapper}`);
    console.log(`   - Audio detectado: ${bestAudio ? `✅ ${bestAudio}` : '❌ No se encontró audio'}`);
    console.log(`   - Fondo detectado: ${bestBg ? `✅ ${bestBg}` : '❌ No se encontró imagen'}`);
    console.log(`   - Hitsound base: ${hasSoftHit ? '✅ soft-hitnormal.wav' : '⚠️ Falta soft-hitnormal.wav'}`);

    if (bestVideo) {
      console.log(`   - Video listo: ✅ ${bestVideo}`);
    } else if (aviVideo) {
      console.log(`   - Video: ⚠️ DETECTADO "${aviVideo}". ¡Conviértelo a MP4 con HandBrake antes de agregarlo!`);
    } else {
      console.log(`   - Video: Ninguno`);
    }

    console.log(`   - Dificultades 4K válidas (${valid4kCharts.length}):`);
    valid4kCharts.forEach((c) => console.log(`      * [${c.version}] (${c.notes} notas) -> ${c.file}`));

    if (ignoredCharts.length) {
      console.log(`   - Mapas descartados (no son 4K):`);
      ignoredCharts.forEach((c) => console.log(`      * ${c.file} (${c.reason})`));
    }

    if (!valid4kCharts.length) {
      console.log('\n   ⚠️ AVISO: Esta carpeta no tiene ninguna dificultad Mania 4K válida.\n');
      continue;
    }

    // Generar ID limpio
    const cleanId = detectedTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'nueva-cancion';

    console.log('\n   📋 CÓDIGO LISTO PARA PEGAR EN songs.js:');
    console.log('   --------------------------------------------------');
    console.log(`  {`);
    console.log(`    id: '${cleanId}',`);
    console.log(`    folder: '${cand.folderName.replace(/'/g, "\\'")}',`);
    console.log(`    title: '${detectedTitle.replace(/'/g, "\\'")}',`);
    console.log(`    artist: '${detectedArtist.replace(/'/g, "\\'")}',`);
    console.log(`    mapper: '${detectedMapper.replace(/'/g, "\\'")}',`);
    console.log(`    audio: '${bestAudio}',`);
    console.log(`    background: '${bestBg}',`);
    if (bestVideo) console.log(`    video: '${bestVideo}',`);
    console.log(`    hitsound: 'soft-hitnormal.wav',`);
    console.log(`    charts: [`);
    valid4kCharts.forEach((c) => {
      console.log(`      '${c.file.replace(/'/g, "\\'")}',`);
    });
    console.log(`    ],`);
    console.log(`  },`);
    console.log('   --------------------------------------------------\n');
  }
}

console.log('============================================================');
if (registeredErrors === 0) {
  console.log('✅ ESTADO DEL JUEGO: Excelente. Las canciones actuales están 100% sanas.');
} else {
  console.log(`⚠️ Se encontraron ${registeredErrors} advertencia(s) en las canciones registradas.`);
}
console.log('============================================================\n');

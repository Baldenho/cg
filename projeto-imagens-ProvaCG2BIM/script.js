// script.js — lógica de carregamento e operações de imagem

// --- Elementos DOM ---
const fileInput = document.getElementById('fileInput');
const loadBtn = document.getElementById('loadBtn');
const fileInfo = document.getElementById('fileInfo');
const originalCanvas = document.getElementById('originalCanvas');
const dimensionsText = document.getElementById('dimensions');
const filesizeText = document.getElementById('filesize');
const resultsGallery = document.getElementById('resultsGallery');
const histogramsContainer = document.getElementById('histograms');
const statsSummary = document.getElementById('statsSummary');

// Operation buttons
const btn75 = document.getElementById('resize75');
const btn50 = document.getElementById('resize50');
const btn25 = document.getElementById('resize25');
const btnWebp = document.getElementById('toWebp');
const btnFlipV = document.getElementById('flipV');
const btnGray = document.getElementById('grayscale');
const btnHistogram = document.getElementById('histogram');

// Canvas context
const orgCtx = originalCanvas.getContext('2d');

// State
let originalImage = new Image();
let originalBlob = null;
let originalDataURL = null;
let originalWidth = 0;
let originalHeight = 0;

// Helpers -------------------------------------------------
function enableOperations(enabled = true) {
  [btn75, btn50, btn25, btnWebp, btnFlipV, btnGray, btnHistogram].forEach(b => b.disabled = !enabled);
}

function clearResults() {
  resultsGallery.innerHTML = '';
  histogramsContainer.innerHTML = '';
  statsSummary.innerHTML = '';
}

function addResultCanvas(canvas, label, blob = null) {
  const wrapper = document.createElement('div');
  const title = document.createElement('p');
  title.textContent = label;
  wrapper.appendChild(title);
  canvas.style.maxHeight = '160px';
  wrapper.appendChild(canvas);

  if (blob) {
    const info = document.createElement('p');
    info.textContent = `Tamanho: ${Math.round(blob.size/1024)} KB`;
    wrapper.appendChild(info);
    const a = document.createElement('a');
    a.textContent = 'Baixar';
    a.href = URL.createObjectURL(blob);
    const ext = blob.type === "image/webp" ? "webp" : "png";
    a.download = `${label.replace(/\s+/g,'_').toLowerCase()}.${ext}`;
    a.className = 'btn';
    a.style.marginTop = '8px';
    wrapper.appendChild(a);
  }

  resultsGallery.appendChild(wrapper);
}

function createCanvas(w,h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.className = 'result-canvas';
  return c;
}

// File handling ------------------------------------------
fileInput.addEventListener('change', () => {
  clearResults();
  const f = fileInput.files[0];
  if (!f) {
    fileInfo.innerHTML = '<p>Nenhum arquivo selecionado</p>';
    loadBtn.disabled = true;
    enableOperations(false);
    return;
  }
  fileInfo.innerHTML = `<p>Arquivo: ${f.name}</p><p>Tipo: ${f.type || '—'}</p><p>Tamanho: ${Math.round(f.size/1024)} KB</p>`;
  loadBtn.disabled = false;
});

loadBtn.addEventListener('click', () => {
  const f = fileInput.files[0];
  if (!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    originalDataURL = reader.result;
    originalImage = new Image();
    originalImage.onload = () => {
      originalWidth = originalImage.naturalWidth;
      originalHeight = originalImage.naturalHeight;
      originalCanvas.width = originalWidth;
      originalCanvas.height = originalHeight;
      orgCtx.clearRect(0,0,originalCanvas.width, originalCanvas.height);
      orgCtx.drawImage(originalImage, 0, 0);
      dimensionsText.textContent = `Dimensões: ${originalWidth} × ${originalHeight}`;
      // convert reader.result back to blob for size (approx)
      fetch(originalDataURL).then(r => r.blob()).then(b => {
        originalBlob = b;
        filesizeText.textContent = `Tamanho do arquivo: ${Math.round(b.size/1024)} KB`;
      });
      enableOperations(true);
    };
    originalImage.src = originalDataURL;
  };
  reader.readAsDataURL(f);
});

// Image operations ---------------------------------------
function resizeAndProduce(scale, label) {
  const w = Math.max(1, Math.floor(originalWidth * scale));
  const h = Math.max(1, Math.floor(originalHeight * scale));
  const c = createCanvas(w,h);
  const ctx = c.getContext('2d');
  ctx.drawImage(originalCanvas, 0, 0, originalWidth, originalHeight, 0, 0, w, h);
  return new Promise(resolve => c.toBlob(blob => resolve({canvas:c, blob}), 'image/png'));
}

btn75.addEventListener('click', async () => {
  const {canvas, blob} = await resizeAndProduce(0.75, '75%');
  addResultCanvas(canvas, 'Redução 75%', blob);
});

btn50.addEventListener('click', async () => {
  const {canvas, blob} = await resizeAndProduce(0.5, '50%');
  addResultCanvas(canvas, 'Redução 50%', blob);
});

btn25.addEventListener('click', async () => {
  const {canvas, blob} = await resizeAndProduce(0.25, '25%');
  addResultCanvas(canvas, 'Redução 25%', blob);
});

btnWebp.addEventListener('click', () => {
  // gerar webp a partir do canvas original
  if (!originalCanvas) return;
  originalCanvas.toBlob(blob => {
    const c = createCanvas(originalWidth, originalHeight);
    const ctx = c.getContext('2d');
    ctx.drawImage(originalCanvas,0,0);
    addResultCanvas(c, 'WEBP (convertido)', blob);
    // mostrar comparação de tamanhos
    const info = document.createElement('p');
    info.textContent = `Original: ${originalBlob ? Math.round(originalBlob.size/1024) + ' KB' : '—'} | WEBP: ${Math.round(blob.size/1024)} KB`;
    resultsGallery.appendChild(info);
  }, 'image/webp', 0.9);
});

btnFlipV.addEventListener('click', () => {
  const c = createCanvas(originalWidth, originalHeight);
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.translate(0, originalHeight);
  ctx.scale(1, -1);
  ctx.drawImage(originalCanvas, 0, 0);
  ctx.restore();
  c.toBlob(blob => addResultCanvas(c, 'Espelhamento vertical', blob));
});

btnGray.addEventListener('click', () => {
  const c = createCanvas(originalWidth, originalHeight);
  const ctx = c.getContext('2d');
  ctx.drawImage(originalCanvas, 0, 0);
  const img = ctx.getImageData(0,0, c.width, c.height);
  const d = img.data;
  for (let i=0; i<d.length; i+=4) {
    const r = d[i], g = d[i+1], b = d[i+2];
    const lum = Math.round(0.299*r + 0.587*g + 0.114*b);
    d[i] = d[i+1] = d[i+2] = lum;
  }
  ctx.putImageData(img,0,0);
  c.toBlob(blob => addResultCanvas(c, 'Tons de cinza', blob));
});

// Histogramas e estatísticas --------------------------------
function computeHistogramAndStats() {
  const w = originalWidth, h = originalHeight;
  const img = orgCtx.getImageData(0,0,w,h);
  const d = img.data;
  const totalPixels = w*h;
  const histR = new Array(256).fill(0);
  const histG = new Array(256).fill(0);
  const histB = new Array(256).fill(0);
  let sumR=0, sumG=0, sumB=0;

  for (let i=0;i<d.length;i+=4) {
    const r=d[i], g=d[i+1], b=d[i+2];
    histR[r]++; histG[g]++; histB[b]++;
    sumR += r; sumG += g; sumB += b;
  }

  function statsFromHist(hist, sum) {
    const total = totalPixels;
    // min
    let min = 0; while(min<256 && hist[min]===0) min++;
    let max = 255; while(max>=0 && hist[max]===0) max--;
    const mean = sum / total;
    // median
    let acc=0; let median=0; for (let i=0;i<256;i++){ acc+=hist[i]; if (acc>= total/2){ median = i; break; }}
    // std
    let varSum = 0; for (let i=0;i<256;i++){ if (hist[i]===0) continue; varSum += (i-mean)*(i-mean)*hist[i]; }
    const std = Math.sqrt(varSum/total);
    return {min, max, mean, median, std};
  }

  const statsR = statsFromHist(histR, sumR);
  const statsG = statsFromHist(histG, sumG);
  const statsB = statsFromHist(histB, sumB);

  return {histR, histG, histB, statsR, statsG, statsB, totalPixels};
}

function drawSimpleBarChart(hist, label, color) {
  const w = 256, h = 100;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  // background
  ctx.fillStyle = 'rgba(10,14,30,0.6)'; ctx.fillRect(0,0,w,h);
  const max = Math.max(...hist);
  for (let i=0;i<256;i++){
    const val = hist[i];
    const barH = max? Math.round((val/max)*(h-10)) : 0;
    ctx.fillStyle = color;
    ctx.fillRect(i, h-1-barH, 1, barH);
  }
  // label
  const wrap = document.createElement('div');
  const t = document.createElement('p'); t.textContent = label; wrap.appendChild(t); wrap.appendChild(c);
  return wrap;
}

btnHistogram.addEventListener('click', () => {
  histogramsContainer.innerHTML = '';
  statsSummary.innerHTML = '';
  const {histR, histG, histB, statsR, statsG, statsB, totalPixels} = computeHistogramAndStats();
  const chartR = drawSimpleBarChart(histR, 'Canal R', 'rgba(255,100,100,0.9)');
  const chartG = drawSimpleBarChart(histG, 'Canal G', 'rgba(100,255,100,0.9)');
  const chartB = drawSimpleBarChart(histB, 'Canal B', 'rgba(100,150,255,0.95)');
  histogramsContainer.appendChild(chartR);
  histogramsContainer.appendChild(chartG);
  histogramsContainer.appendChild(chartB);

  function makeStatBlock(name, stats){
    const block = document.createElement('div');
    block.innerHTML = `<h3>${name}</h3>
      <p>Min: ${stats.min}</p>
      <p>Max: ${stats.max}</p>
      <p>Média: ${stats.mean.toFixed(2)}</p>
      <p>Mediana: ${stats.median}</p>
      <p>Desvio-padrão: ${stats.std.toFixed(2)}</p>`;
    return block;
  }

  statsSummary.appendChild(makeStatBlock('R', statsR));
  statsSummary.appendChild(makeStatBlock('G', statsG));
  statsSummary.appendChild(makeStatBlock('B', statsB));

  // Also show analysis of bits
  const imgData = orgCtx.getImageData(0,0, originalWidth, originalHeight);
  const channels = imgData.data.length / (originalWidth * originalHeight);
  const bitsPerChannel = 8; const bitsPerPixel = bitsPerChannel * channels;
  const sizeInBytes = originalWidth * originalHeight * channels;
  const table = document.createElement('div');
  table.innerHTML = `<h3>Estrutura / Bits</h3>
    <p>Dimensões: ${originalWidth} x ${originalHeight}</p>
    <p>Canais: ${channels}</p>
    <p>Bits por canal: ${bitsPerChannel}</p>
    <p>Bits por pixel: ${bitsPerPixel}</p>
    <p>Tamanho em memória (bytes): ${sizeInBytes}</p>`;
  statsSummary.appendChild(table);
});

// Inicialização
enableOperations(false);

// End of file

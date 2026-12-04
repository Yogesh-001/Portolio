const strands = [
  [-167, .94], [-134, .83], [-103, .99], [-73, .87], [-40, 1.02], [-12, .88],
  [17, .96], [52, 1.02], [85, .91], [113, .85], [145, 1.02], [171, .88],
];

const rings = [.13, .23, .34, .47, .59, .72, .84, .95];

function polarPoint(angle, radius, center) {
  const radians = angle * Math.PI / 180;
  return [center + Math.cos(radians) * radius, center + Math.sin(radians) * radius];
}

export function drawWeb(canvas, ambient = false) {
  const ctx = canvas.getContext("2d");
  const center = canvas.width / 2;
  const radius = center * .93;
  const edge = strands.map(([angle, length]) => polarPoint(angle, radius * length, center));
  const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height * .86);
  gradient.addColorStop(0, "#ff8b9b");
  gradient.addColorStop(.32, "#fb5275");
  gradient.addColorStop(.57, "#bf78bd");
  gradient.addColorStop(1, "#779df5");

  ctx.strokeStyle = gradient;
  ctx.lineCap = "round";
  ctx.lineWidth = ambient ? 1.4 : 1.8;
  ctx.globalAlpha = ambient ? .68 : .84;
  ctx.beginPath();
  for (const [x, y] of edge) {
    ctx.moveTo(center, center);
    ctx.lineTo(x, y);
  }
  ctx.stroke();

  if (!ambient) {
    ctx.shadowBlur = 8;
    ctx.shadowColor = "#fa4c7a";
  }
  rings.forEach((fraction, ring) => {
    const points = edge.map(([x, y], index) => {
      const shift = Math.sin(index * 2.4 + ring * 1.07) * .019;
      return [center + (x - center) * (fraction + shift), center + (y - center) * (fraction + shift)];
    });
    ctx.lineWidth = ambient ? .9 : 1.35 + Number(ring === 4 || ring === 6) * .4;
    ctx.globalAlpha = (ambient ? .44 : .81) - ring * .037;
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.forEach(([x, y], index) => {
      const [nextX, nextY] = points[(index + 1) % points.length];
      const midX = (x + nextX) / 2;
      const midY = (y + nextY) / 2;
      const sag = .12 + .08 * Math.sin((ring + 1) * .7 + index * .92) ** 2;
      ctx.quadraticCurveTo(midX + (center - midX) * sag, midY + (center - midY) * sag, nextX, nextY);
    });
    ctx.stroke();
  });

  if (ambient) return;
  ctx.shadowBlur = 11;
  ctx.shadowColor = "#f9538c";
  edge.forEach(([x, y], index) => {
    const position = [.47, .71, .94, .83][index % 4];
    const sparkX = center + (x - center) * position;
    const sparkY = center + (y - center) * position;
    ctx.fillStyle = index % 2 ? "#f5b3de" : "#c5bbfa";
    ctx.globalAlpha = .59 + (index % 3) * .11;
    ctx.beginPath();
    ctx.arc(sparkX, sparkY, 2.4 + (index % 4) * .43, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#fff0fa";
  ctx.beginPath();
  ctx.arc(center, center, 4.5, 0, Math.PI * 2);
  ctx.fill();
}

const networks = {
  cluster: [[100, 125], [200, 63], [200, 125], [200, 187], [330, 125], [455, 70], [455, 179], [566, 125]],
  orbit: [[125, 128], [208, 75], [230, 170], [338, 123], [445, 170], [467, 77], [560, 125]],
  lattice: [[117, 74], [132, 179], [250, 125], [333, 53], [338, 190], [429, 125], [544, 62], [560, 174]],
  branches: [[92, 124], [210, 76], [210, 178], [320, 125], [440, 77], [440, 177], [555, 125]],
};

const connections = {
  cluster: [[0,1], [0,2], [0,3], [1,4], [2,4], [3,4], [4,5], [4,6], [5,7], [6,7]],
  orbit: [[0,1], [0,2], [1,3], [2,3], [3,4], [3,5], [4,6], [5,6], [1,5], [2,4]],
  lattice: [[0,1], [0,2], [1,2], [2,3], [2,4], [3,5], [4,5], [5,6], [5,7], [6,7], [3,4]],
  branches: [[0,1], [0,2], [1,3], [2,3], [3,4], [3,5], [4,6], [5,6]],
};

function drawNetwork(ctx, pattern, color) {
  const nodes = networks[pattern];
  ctx.strokeStyle = color;
  ctx.globalAlpha = .63;
  ctx.lineWidth = 1.65;
  for (const [from, to] of connections[pattern]) {
    const [x, y] = nodes[from];
    const [endX, endY] = nodes[to];
    const midX = (x + endX) / 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(midX, y, midX, endY, endX, endY);
    ctx.stroke();
  }

  for (const [index, [x, y]] of nodes.entries()) {
    const featured = index === Math.floor(nodes.length / 2);
    const size = featured ? 17 : 10;
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#171a2d";
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
    ctx.strokeRect(x - size, y - size, size * 2, size * 2);
    ctx.fillStyle = color;
    ctx.fillRect(x - 2, y - 2, 4, 4);
    if (featured) {
      ctx.globalAlpha = .3;
      ctx.strokeRect(x - size - 8, y - size - 8, 2 * size + 16, 2 * size + 16);
    }
  }
}

function drawSignal(ctx, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  const inset = 54;
  const pulse = [0, 1, 3, 2, 5, 3, 7, 4, 8, 5, 9, 6, 11, 7, 13, 10, 13, 12, 16, 12, 17, 14, 17, 16];
  for (let layer = 0; layer < 3; layer++) {
    ctx.globalAlpha = [.40, .86, .28][layer];
    ctx.beginPath();
    pulse.forEach((value, index) => {
      const x = inset + index * (width - inset * 2) / (pulse.length - 1);
      const y = 169 - value * (3 + layer) + layer * 25;
      if (index === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();
  }
}

function drawChips(ctx, color) {
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.8;
  for (let chip = 0; chip < 3; chip++) {
    const x = 107 + chip * 170;
    ctx.globalAlpha = .68;
    ctx.strokeRect(x, 77, 94, 94);
    ctx.globalAlpha = .25;
    ctx.strokeRect(x + 11, 88, 72, 72);
    for (let pin = 0; pin < 5; pin++) {
      const offset = 14 + pin * 16.5;
      ctx.globalAlpha = .5;
      ctx.fillRect(x + offset, 65, 2, 12);
      ctx.fillRect(x + offset, 171, 2, 12);
      ctx.fillRect(x - 12, 77 + offset, 12, 2);
      ctx.fillRect(x + 94, 77 + offset, 12, 2);
    }
    ctx.globalAlpha = .86;
    ctx.fillRect(x + 42, 119, 10, 10);
    if (chip < 2) {
      ctx.globalAlpha = .35;
      ctx.fillRect(x + 106, 124, 52, 2);
    }
  }
}

export function drawCard(canvas, pattern, color) {
  const ctx = canvas.getContext("2d");
  const {width, height} = canvas;
  ctx.save();
  ctx.globalAlpha = .21;
  ctx.fillStyle = color;
  for (let x = 10; x < width; x += 18) {
    for (let y = 10; y < height; y += 18) ctx.fillRect(x, y, 1.5, 1.5);
  }
  ctx.strokeStyle = color;
  ctx.globalAlpha = .28;
  ctx.strokeRect(20, 20, width - 40, height - 40);
  ctx.restore();

  if (pattern === "signal") drawSignal(ctx, color, width);
  else if (pattern === "chips") drawChips(ctx, color);
  else drawNetwork(ctx, pattern, color);
}

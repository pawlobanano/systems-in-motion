const SPACE = 13;
const SCALE = 2;
const INK = 8;

function stand(near, far) {
  return far - near >= SPACE ? near + SPACE : (near + far + Math.sqrt(2 * SPACE ** 2 - (far - near) ** 2)) / 2;
}

export async function cardGaps(cursor) {
  const [, source, ...hot] = cursor.match(/url\("(.+?)"\) (\d+) (\d+)/);
  const [hotX, hotY] = hot.map(Number);
  const image = new Image();
  image.src = source;
  await image.decode();
  const width = image.width * SCALE;
  const height = image.height * SCALE;
  const context = new OffscreenCanvas(width, height).getContext("2d");
  context.drawImage(image, 0, 0, width, height);
  const { data } = context.getImageData(0, 0, width, height);
  const ink = [];
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) if (data[(row * width + column) * 4 + 3] > INK) ink.push([(column + 0.5) / SCALE - hotX, (row + 0.5) / SCALE - hotY]);
  }
  const edge = 0.5 / SCALE;
  const gap = (across, down) =>
    ink.reduce((most, [x, y]) => {
      const u = across * x + edge;
      const v = down * y + edge;
      return Math.max(most, stand(Math.min(u, v), Math.max(u, v)));
    }, 0);
  return { right: { below: gap(1, 1), above: gap(1, -1) }, left: { below: gap(-1, 1), above: gap(-1, -1) } };
}

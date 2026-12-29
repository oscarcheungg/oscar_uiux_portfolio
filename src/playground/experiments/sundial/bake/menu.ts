/* The menu under the table's glass, drawn once and shipped as a picture
   (../menu.webp). It is nobody's: the dishes are the ones every cha chaan teng
   has, and the three on the table are on it. */

const SIZE = 2560; // pixels, for a sheet 104 cm across
const CM = SIZE / 104;
const PAPER = '#f2ead7';
const GREEN = '#1d4736';
const RED = '#8f2a22';
const INK = '#26312b';
const SONG = "900 1px 'Songti TC', 'Songti SC', serif";
const HEI = "600 1px 'PingFang HK', 'Heiti TC', sans-serif";

type Dish = [name: string, price: string];

export function drawMenu() {
  const c = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE });
  const g = c.getContext('2d')!;
  g.scale(CM, CM);
  g.fillStyle = PAPER;
  g.fillRect(0, 0, 104, 104);
  g.textBaseline = 'middle';

  const font = (face: string, size: number) => (g.font = face.replace('1px', `${size}px`));
  const box = (x: number, y: number, w: number, h: number, r = 0) => (g.beginPath(), g.roundRect(x, y, w, h, r));

  /* A double line, with a small key worked into each corner. */
  const frame = (x: number, y: number, w: number, h: number, color: string) => {
    g.strokeStyle = color;
    g.lineWidth = 0.16;
    g.strokeRect(x, y, w, h);
    g.lineWidth = 0.07;
    g.strokeRect(x + 0.45, y + 0.45, w - 0.9, h - 0.9);
    g.lineWidth = 0.13;
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
      g.fillStyle = PAPER;
      g.fillRect(Math.min(cx - 0.12 * sx, cx + 2.3 * sx), Math.min(cy - 0.12 * sy, cy + 2.3 * sy), 2.42, 2.42);
      g.beginPath();
      [[2.3, 0], [0, 0], [0, 2.3], [1.75, 2.3], [1.75, 0.55], [0.6, 0.55], [0.6, 1.7], [1.2, 1.7], [1.2, 1.1]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](cx + a * sx, cy + b * sy));
      g.stroke();
    }
  };
  /* Characters one under the other. */
  const down = (words: string, x: number, y: number, size: number, color: string, face = SONG) => {
    g.fillStyle = color;
    g.textAlign = 'center';
    font(face, size);
    [...words].forEach((ch, i) => g.fillText(ch, x, y + i * size * 1.12));
  };
  /* A heading in a bar, and what comes under it, each with its price. */
  const list = (x: number, y: number, w: number, head: string, dishes: Dish[], color = GREEN, step = 2.75) => {
    y += 1;
    g.fillStyle = color;
    box(x, y, w, 3.4, 0.35);
    g.fill();
    g.fillStyle = PAPER;
    g.textAlign = 'center';
    font(SONG, 2.15);
    g.letterSpacing = '0.7px';
    g.fillText(head, x + w / 2 + 0.35, y + 1.78);
    g.letterSpacing = '0px';
    dishes.forEach(([name, price], i) => {
      const at = y + 5.5 + i * step;
      g.fillStyle = INK;
      g.textAlign = 'left';
      font(HEI, 1.5);
      g.fillText(name, x + 0.4, at);
      const from = x + 0.9 + g.measureText(name).width;
      g.textAlign = 'right';
      g.fillStyle = color;
      font(HEI, 1.42);
      g.fillText(price, x + w - 0.4, at);
      const to = x + w - 0.9 - g.measureText(price).width;
      g.fillStyle = 'rgba(38, 49, 43, 0.38)';
      for (let d = from; d < to; d += 0.55) g.fillRect(d, at + 0.42, 0.13, 0.13);
    });
  };
  /* A tall panel of one colour with a name down it. */
  const panel = (x: number, y: number, w: number, h: number, color: string, words: string, size: number) => {
    g.fillStyle = color;
    box(x, y, w, h, 0.4);
    g.fill();
    g.strokeStyle = 'rgba(242, 234, 215, 0.75)';
    g.lineWidth = 0.09;
    box(x + 0.5, y + 0.5, w - 1, h - 1, 0.2);
    g.stroke();
    down(words, x + w / 2, y + h / 2 - ((words.length - 1) * size * 1.12) / 2, size, PAPER);
  };
  /* A tall oval, for what one must have. */
  const oval = (x: number, y: number, words: string) => {
    g.fillStyle = RED;
    g.beginPath();
    g.ellipse(x, y, 2, 3.3, 0, 0, 7);
    g.fill();
    down(words, x, y - 1.15, 2.05, PAPER);
  };
  /* Round pictures, from above. */
  const round = (x: number, y: number, r: number, ...rings: [number, string][]) => {
    for (const [k, color] of rings) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(x, y, r * k, 0, 7);
      g.fill();
    }
  };
  const tart = (x: number, y: number) => round(x, y, 2.5, [1, GREEN], [0.92, '#e7dcc4'], [0.76, '#c98a3c'], [0.67, '#dda552'], [0.58, '#f0bf45'], [0.4, '#f4c956']);
  const cup = (x: number, y: number) => round(x, y, 2.5, [1, GREEN], [0.92, '#d9cdb4'], [0.78, '#fbf8f0'], [0.5, '#e9e4d8'], [0.45, '#b77a4b'], [0.36, '#c08555']);
  const eggs = (x: number, y: number) => {
    round(x, y, 2.5, [1, GREEN], [0.92, '#e7dcc4'], [0.8, '#fbf8f0'], [0.66, '#efe9dc']);
    for (const [a, b] of [[-0.62, 0.1], [0.62, -0.18]]) {
      round(x + a, y + b, 0.82, [1, '#fffdf6']);
      round(x + a, y + b, 0.36, [1, '#efab33']);
    }
  };

  // Down the left.
  panel(3, 4, 8, 34, GREEN, '馳名茶餐廳', 4.6);
  list(14, 5, 20, '小食', [['炸雞翼', '$32'], ['咖喱魚蛋', '$24'], ['蘿蔔糕', '$22'], ['西多士', '$28'], ['炸薯條', '$22'], ['腸粉', '$20']]);
  frame(13, 3, 22, 26, GREEN);
  list(4, 43, 20, '早餐', [['鮮茄通粉', '$38'], ['火腿奄列', '$36'], ['炒蛋多士', '$34'], ['腸仔煎蛋', '$34'], ['牛油餐包', '$14']], RED, 2.45);
  frame(3, 41, 22, 21.6, RED);
  list(4, 67.5, 20, '包餅', [['菠蘿包', '$10'], ['菠蘿油', '$16'], ['雞尾包', '$11'], ['蛋撻', '$9'], ['紙包蛋糕', '$12']], GREEN, 2.45);
  frame(3, 65.5, 22, 21.6, GREEN);

  // Along the top, far from the eye.
  list(39, 5, 26, '飯類', [['乾炒牛河', '$56'], ['揚州炒飯', '$54'], ['焗豬扒飯', '$58'], ['滑蛋蝦仁飯', '$60'], ['粟米魚塊飯', '$52'], ['豉汁排骨飯', '$54']]);
  frame(38, 3, 28, 26, GREEN);
  panel(69, 4, 8, 34, RED, '全日常餐', 5.2);
  list(81, 5, 19, '湯羹', [['羅宋湯', '$26'], ['忌廉湯', '$26'], ['粟米羹', '$28'], ['雲吞湯', '$34'], ['紫菜湯', '$24'], ['例湯', '$20']]);
  frame(80, 3, 21, 26, GREEN);

  // The middle, where the things stand.
  frame(28, 41, 38, 21.6, GREEN);
  g.fillStyle = GREEN;
  g.textAlign = 'center';
  font(SONG, 6);
  g.letterSpacing = '1.6px';
  g.fillText('港式風味', 47.8, 49.4);
  font(SONG, 2.2);
  g.letterSpacing = '1.1px';
  g.fillText('即叫即製　不含味精', 47.6, 55.6);
  g.letterSpacing = '0px';
  oval(73, 57, '必食');

  // Nearest the eye. Below these the paper is left bare: the time is there.
  list(29, 67.5, 21, '飲品', [['凍檸茶', '$22'], ['港式奶茶', '$20'], ['鴛鴦', '$22'], ['檸檬可樂', '$22'], ['紅豆冰', '$30']], RED, 2.45);
  frame(28, 65.5, 23, 21.6, RED);
  list(55, 67.5, 21, '粉麵', [['沙嗲牛肉麵', '$42'], ['餐蛋公仔麵', '$38'], ['雪菜肉絲米', '$40'], ['五香肉丁麵', '$40'], ['火腿通粉', '$36']], GREEN, 2.45);
  frame(54, 65.5, 23, 21.6, GREEN);
  panel(80, 65.5, 8, 21.6, RED, '下午茶', 4.6);

  // Down the right.
  list(81, 43, 19, '多士', [['奶醬多', '$20'], ['油占多', '$20'], ['煉奶多', '$20'], ['公司治', '$42'], ['蛋治', '$26']], GREEN, 2.45);
  frame(80, 41, 21, 21.6, GREEN);
  tart(94.4, 69);
  cup(94.4, 76);
  eggs(94.4, 83);
  return c;
}

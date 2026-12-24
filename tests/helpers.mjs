/* ブラウザー用のファイルを、そのまま Node で読む。どれも globalThis に部品を1つ置く */
import '../js/spring.js';
import '../js/spring-drawing.js';
import '../js/measure-figure.js';
import '../js/contact-check.js';

export const { SpringMath, SpringDrawing, MeasureFigure, ContactCheck } = globalThis;

/* 画面で選べる64通り */
export const allSizes = [0.8, 1.0, 1.2, 1.6].flatMap((wire) =>
  [10, 12, 14, 16].flatMap((outer) => [6, 8, 10, 12].map((coils) => ({ wire, outer, coils }))),
);

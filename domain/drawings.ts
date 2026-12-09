export type DrawingPoint = { time: number; price: number };
export type ChartDrawing = {
  id: string;
  kind: 'horizontal' | 'trend' | 'zone';
  a: DrawingPoint;
  b?: DrawingPoint;
};

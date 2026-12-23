// Barcha ikonkalar uchun umumiy props va o'lcham hisobi

export type IconProps = {
  /** Kenglik (px); balandlik viewBox nisbatiga qarab hisoblanadi */
  size?: number;
  /** width va height ikkalasi berilsa, aynan shu o'lchamlar olinadi */
  width?: number;
  height?: number;
  /** Berilmasa, ikonkaning standart rangi olinadi */
  color?: string;
  strokeWidth?: number;
};

export type ViewBox = { width: number; height: number };

// Hech narsa berilmasa viewBox o'lchami; size/width berilsa balandlik nisbat bo'yicha
export function resolveIconSize(
  viewBox: ViewBox,
  { size, width, height }: Pick<IconProps, "size" | "width" | "height">,
): { width: number; height: number } {
  const w = width ?? size ?? viewBox.width;
  const scaled = width !== undefined || size !== undefined;
  const h = height ?? (scaled ? (w * viewBox.height) / viewBox.width : viewBox.height);
  return { width: w, height: h };
}
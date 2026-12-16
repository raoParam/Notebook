export const CANVAS_COLORS = {
  paper: '#FFFFFF',
  grid: '#DDD7CE',
  selection: '#426046',
  selectionFill: 'rgb(66 96 70 / 12%)',
} as const;

export const STROKE_COLORS = [
  { label: 'Black', value: '#1e1e1e' },
  { label: 'Dark Slate', value: '#495057' },
  { label: 'Red', value: '#e03131' },
  { label: 'Orange', value: '#f76707' },
  { label: 'Yellow', value: '#f59f00' },
  { label: 'Green', value: '#2f9e44' },
  { label: 'Blue', value: '#1971c2' },
  { label: 'Purple', value: '#9c36b5' },
  { label: 'White', value: '#ffffff' },
] as const;

export const FILL_COLORS = [
  { label: 'Transparent', value: 'transparent' },
  { label: 'White', value: '#ffffff' },
  { label: 'Soft Gray', value: '#e9ecef' },
  { label: 'Soft Red', value: '#ffc9c9' },
  { label: 'Soft Orange', value: '#ffe8cc' },
  { label: 'Soft Yellow', value: '#ffec99' },
  { label: 'Soft Green', value: '#b2f2bb' },
  { label: 'Soft Blue', value: '#a5d8ff' },
  { label: 'Soft Purple', value: '#eebefa' },
] as const;

export const STROKE_WIDTHS = [
  { label: 'Thin', value: 2 },
  { label: 'Medium', value: 4 },
  { label: 'Thick', value: 6 },
  { label: 'Extra', value: 10 },
] as const;

export const FONT_SIZES = [
  { label: 'S', value: 16 },
  { label: 'M', value: 22 },
  { label: 'L', value: 30 },
  { label: 'XL', value: 40 },
] as const;

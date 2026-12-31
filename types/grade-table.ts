export type TableCell = number | string | null;

/** Строка ведомости. email: студент проведения, чья это строка. null: его не нашли. total: общий балл из файла или введённый преподавателем. Пока его нет, балл считается по коэффициентам. exam: балл за экзамен из файла. Он виден, пока на сайте нет оценки. */
export type TableRow = { name: string; email: string | null; cells: TableCell[]; total?: TableCell; exam?: TableCell };

/** С чего начинается формула общего балла: коэффициенты столбцов по порядку и экзамена. null: столбец не считается. */
export type TableWeights = { columns: (number | null)[]; exam: number | null };

/** Цвет из палитры сайта или точный цвет ячейки из файла. */
export type PaletteColor = "red" | "orange" | "yellow" | "green" | "blue" | "purple";
export type CellColor = PaletteColor | `#${string}`;

/** Раскрашенные ячейки: ключ из cellKey. */
export type CellColors = Record<string, CellColor>;

/** Лист файла (sheet пуст, если файла нет): столбцы без имени студента, строки студентов и цвета ячеек. */
export type TableSheet = { sheet: string; columns: string[]; rows: TableRow[]; colors: CellColors };

/** Столбец на экране: номер столбца таблицы, оценка за экзамен или общий балл. */
export type ColumnPlace = number | "exam" | "total";

/** Заданная ширина столбцов в пикселях. Ключ: ColumnPlace или name. Столбца нет: ширина по содержимому. */
export type ColumnWidths = Partial<Record<string, number>>;

/** Свои названия столбцов, которые добавляет сайт. */
export type TableLabels = { exam?: string; total?: string };

/** Загруженная ведомость. version меняется с каждым файлом и набором столбцов. added: сколько последних столбцов создано на сайте. source: названия столбцов до переименования, как в файле. */
export type GradeTable = TableSheet & { version: string; weights: TableWeights; added: number; order: ColumnPlace[]; source: string[]; labels: TableLabels; widths: ColumnWidths };

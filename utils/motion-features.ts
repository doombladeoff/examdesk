// Подгружается лениво (см. MotionProvider), чтобы не раздувать первый бандл.
// domMax нужен для layoutId (индикаторы меню и переключателя темы).
import { domMax } from "motion/react";

export default domMax;

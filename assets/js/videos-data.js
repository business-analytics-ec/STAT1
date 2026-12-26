/* Единый список видео курса. Чтобы добавить видео, допишите объект в массив VIDEOS.
   id — код ролика YouTube (после v= или youtu.be/); module — m1…m6; type: 'video' | 'playlist' (для плейлиста укажите list). */
window.VIDEOS = [
  { id: 'uJpDzHGUamg', module: 'm1', topic: 'Основы статистического анализа', title: 'EDA, РАЗВЕДОЧНЫЙ И ПЕРВИЧНЫЙ АНАЛИЗ ДАННЫХ | MATPLOTLIB, SEABORN - 1 часть',
    desc: 'Разведочный и первичный анализ данных (EDA) в Python: визуализация с помощью Matplotlib и Seaborn.', type: 'video' },
  { id: '28XZf0Fv9-0', module: 'm1', topic: 'Разведочный анализ данных', title: 'КОД. EDA, РАЗВЕДОЧНЫЙ И ПЕРВИЧНЫЙ АНАЛИЗ ДАННЫХ | MATPLOTLIB, SEABORN - 2 часть',
    desc: 'Разбор кода разведочного и первичного анализа данных в Python: Matplotlib и Seaborn.', type: 'video' }
];
window.MODULE_NAMES = { m1: 'M1 · Разведочный анализ', m2: 'M2 · Инференциальная статистика', m3: 'M3 · Регрессия', m4: 'M4 · Логит-модели', m5: 'M5 · Временные ряды', m6: 'M6 · Машинное обучение' };

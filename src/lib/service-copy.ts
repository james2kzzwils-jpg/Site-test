import type { ServiceId } from './service-index';
import type { Locale } from '@/i18n/LanguageContext';

type Summary = {
  title: string;
  intro: string;
  steps: [string, string, string];
  examples: [string, string];
  request: string;
  draft: string;
  alt: string;
};

export const serviceCopy: Record<ServiceId, Record<Locale, Summary>> = {
  'product-cgi': {
    ru: {
      title: '3D-ролики для парфюмерии, косметики и одежды',
      intro: 'Создаю предметную 3D-анимацию для запуска коллекций. Из одной сцены можно собрать ролик для сайта, вертикальные версии для соцсетей и кадры для каталога.',
      steps: [
        'Начнём с ключевого кадра. На нём согласуем оттенок стекла, читаемость этикетки или фактуру ткани. Если для запуска нужна только обложка, на этом можно остановиться.',
        'Для ролика сначала покажу черновой монтаж. На этом этапе легко поменять движение камеры и момент появления продукта. Затем добавлю симуляции, свет и цветокоррекцию.',
        'Согласуем главный формат и проверим кадрирование под 16:9 и 9:16. На стоимость влияют наличие модели, число ракурсов, цветов и версий для площадок.',
      ],
      examples: ['Авторский тест света на стекле и движения ткани вокруг флакона.', 'Авторская серия с одним худи в разных световых схемах.'],
      request: 'Пришлите фото или модель продукта, дату запуска и площадки. Укажите, сколько нужно цветов и есть ли макет этикетки. Для первой оценки достаточно ссылки на продукт.',
      draft: 'Андрей, привет! Интересует 3D-ролик для запуска продукта. Хочу обсудить ключевой кадр, форматы и стоимость.',
      alt: 'Кадр из авторской 3D-анимации парфюмерного флакона',
    },
    en: {
      title: '3D product films for fragrance, beauty and fashion',
      intro: 'I create CGI for product launches. One scene can supply a website film, vertical social edits and stills for your catalogue.',
      steps: [
        'Start with one hero frame to check the tint of the glass, label readability or the fabric weave. If you only need a campaign still, we can finish there.',
        'For a film, I share a rough edit to lock the camera move and the reveal before adding simulations, final lighting and colour.',
        'We agree on the main crop and check framing for 16:9 and 9:16. The estimate depends on model readiness, angles, colourways and cutdowns.',
      ],
      examples: ['Personal study of light through glass and fabric moving around a bottle.', 'Personal series exploring one hoodie under different lighting setups.'],
      request: 'Send a product photo or model, launch date and intended placements. Mention the colourways and any label artwork. A product link is enough for a first look.',
      draft: 'Hi Andrey, I’m planning a product launch. Can we discuss a hero frame, film formats and budget?',
      alt: 'Still from a personal 3D fragrance film',
    },
  },
  'led-visuals': {
    ru: {
      title: 'Контент для LED-экранов, выставок и сцены',
      intro: 'Делаю бесшовные 3D-лупы для павильонов, сцен и инсталляций. Учитываю форму экрана, расстояние до зрителя и точку обзора.',
      steps: [
        'По схеме площадки определим, где зритель видит экран целиком, а где только фрагмент. Проверим композицию на макете, особенно для потолков и нескольких панелей.',
        'Соберу пробный цикл в Unreal Engine или Blender. На превью проверим темп, контраст и переход от последнего кадра к первому.',
        'Подготовлю тестовый файл для технического прогона. После проверки у команды площадки соберу финальные версии под согласованные разрешение, частоту кадров и кодек.',
      ],
      examples: ['Потолочная панорама в Unreal Engine. В кейсе есть запись с площадки.', 'Заставки и переходы между выступлениями в одной визуальной системе.'],
      request: 'Пришлите схему или фото площадки, разрешение в пикселях, длительность цикла и дату технического прогона. Если спецификации ещё нет, начнём с размеров и фото.',
      draft: 'Андрей, привет! Нужна графика для LED-экрана. Хочу обсудить формат, сроки и тестовый прогон.',
      alt: 'Визуализация космической панорамы на потолке павильона',
    },
    en: {
      title: 'LED screen content for exhibitions and live events',
      intro: 'I make seamless 3D loops for pavilions, stages and installations, composing each sequence for the screen geometry and the audience’s viewing angle.',
      steps: [
        'We use a floor plan to identify where viewers see the entire screen or just a section. A mockup helps check the composition across ceilings and multiple panels.',
        'I build a loop in Unreal Engine or Blender. A preview lets us review contrast, pace and the join between the last and first frames.',
        'I supply a test file for playback at the venue. After the technical check I export the agreed pixel maps, frame rates and codecs.',
      ],
      examples: ['An overhead panorama in Unreal Engine, including footage from the installation.', 'A coordinated set of title sequences and speaker transitions.'],
      request: 'Send a venue plan or photo, screen resolution, loop duration and technical rehearsal date. If playback specs are pending, dimensions and a photo are enough to start.',
      draft: 'Hi Andrey, we need LED screen content for an event. Can we discuss the screen layout, timeline and playback test?',
      alt: 'Mockup of a space panorama on the ceiling of a pavilion',
    },
  },
  'studio-support': {
    ru: {
      title: 'CG-художник на проект или отдельный шот',
      intro: 'Подключаюсь удалённо к командам продакшна. Беру симуляции в Houdini, свет и материалы в Blender, трекинг, замену фона и композитинг в After Effects.',
      steps: [
        'Разберу шот с продюсером или супервайзером. Сверим референс, камеру, версию сцены, диапазон кадров и требования к передаче материалов.',
        'Для сложного движения ткани или замены окружения предложу короткий оплачиваемый тест. На нём проверим физику, маски и совпадение света до расчёта всего шота.',
        'По договорённости передам рендер, EXR-пассы, кэш Alembic или рабочую сцену. Можно оценить один шот или заранее обсудить блок смен.',
      ],
      examples: ['Как я собираю одежду, складки и посадку ткани. Авторский проект.', 'Как совмещаю симуляцию и предметный свет в одном кадре. Авторский проект.'],
      request: 'Напишите, что уже готово, какая часть шота нужна от меня и когда первый просмотр. Под NDA достаточно обезличенного описания задачи и длительности.',
      draft: 'Андрей, привет! Ищем CG-художника на проект. Хочу сверить доступность, задачу по шоту и формат передачи.',
      alt: 'Авторское исследование ткани и освещения на 3D-модели худи',
    },
    en: {
      title: 'Remote CG artist for production teams',
      intro: 'I take on individual shots or join a production for a block of days. My work covers Houdini simulations, Blender lighting and materials, tracking and compositing in After Effects.',
      steps: [
        'I review the shot with a producer or supervisor. We confirm the reference, camera, scene version, frame range and handoff requirements.',
        'For complex cloth or environment replacement, I can start with a short paid test. We check motion, masks and lighting before processing the full shot.',
        'We agree on a final render, EXR passes, an Alembic cache or a working scene. I can quote a single shot or discuss a block of production days.',
      ],
      examples: ['A personal study of garment construction, folds and fit.', 'A personal study combining simulation and product lighting in a single shot.'],
      request: 'Tell me what is ready, which part of the shot you need me to handle and when the first review is due. For NDA work, an anonymised description and shot length are enough.',
      draft: 'Hi Andrey, we’re looking for CG support on a production. Can we discuss availability, shot scope and handoff?',
      alt: 'Study of fabric and light on a 3D hoodie',
    },
  },
};

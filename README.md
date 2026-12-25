<div align="center">

# 🎓 МПТ — расписание и сервисы

Расписание занятий, замены, экзамены и справки МПТ в одном удобном приложении

[![Deploy](https://github.com/crewdevo/mpt-diary/actions/workflows/deploy.yml/badge.svg)](https://github.com/crewdevo/mpt-diary/actions/workflows/deploy.yml)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)

### [🚀 Открыть приложение](https://crewdevo.github.io/mpt-diary/)

<img src="docs/screenshots/desktop.png" alt="Расписание занятий на компьютере" width="850">

</div>

## ✨ Возможности

- 📅 **Расписание** на день и неделю с учётом числителя и знаменателя
- 🔄 **Замены и отмены** пар прямо в расписании и на отдельной вкладке
- 👩‍🏫 **Режим преподавателя** с расписанием по фамилии
- ⭐ **Избранное** и группа по умолчанию
- 🎓 **Экзамены** с поиском по специальности
- 📄 **Справки**: сроки, место получения и ссылки на оформление
- 🔔 **Уведомления** о новых заменах, пока приложение открыто
- 🎨 **Четыре цветовые темы** и тёмный режим
- 📱 Удобный интерфейс на телефоне и компьютере

## 📱 На телефоне

<div align="center">
  <img src="docs/screenshots/mobile-schedule.png" alt="Расписание" width="260">
  <img src="docs/screenshots/mobile-changes.png" alt="Изменения в расписании" width="260">
  <img src="docs/screenshots/mobile-dark.png" alt="Тёмная тема" width="260">
</div>

## 🛠 Запуск на компьютере

Нужен [Node.js](https://nodejs.org/) 22 или новее.

```bash
git clone https://github.com/crewdevo/mpt-diary.git
cd mpt-diary
npm ci
npm run dev
```

При локальном запуске без настройки API показывается сохранённая копия расписания из `src/schedule.json`. Чтобы получать свежие данные, нужен API, доступный по адресу из переменной `VITE_SCHEDULE_URL`.

| Команда | Что делает |
| --- | --- |
| `npm run dev` | Запускает режим разработки |
| `npm run build` | Собирает проект в `dist/` |
| `npm run preview` | Показывает собранную версию |

## ⚙️ Переменные окружения

| Переменная | Назначение |
| --- | --- |
| `VITE_SCHEDULE_URL` | Адрес расписания, по умолчанию `/api/schedule` |
| `VITE_DEVELOPER_EMAIL` | Почта для кнопки «Связаться с разработчиком» |

## 🚢 Деплой

Сайт публикуется на GitHub Pages через [GitHub Actions](.github/workflows/deploy.yml): при каждом пуше в `main`, вручную и по расписанию (раз в 30 минут, возможны задержки). При каждом запуске скачивается свежее расписание.

## 📁 Структура

```
src/
├── App.tsx         # экраны и настройки
├── Timetable.tsx   # расписание на день и неделю
├── model.ts        # типы и расчёт замен
└── schedule.json   # сохранённая копия расписания
```

## 📚 Источник данных

Расписание и замены берутся с сайта [mpt.ru](https://mpt.ru/). При расхождениях ориентируйтесь на официальный сайт.

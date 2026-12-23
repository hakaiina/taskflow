import { BookOpen, ClipboardList, Flag, FlaskConical, Target } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Legend() {
  return <article className="legend">
    <header className="page-heading">
      <div>
        <h1>Легенда</h1>
        <p>Описание учебного стенда и задания для практики тестирования.</p>
      </div>
    </header>
    <section className="legend-intro">
      <span className="legend-icon"><BookOpen size={23}/></span>
      <div>
        <h2>Что такое TaskFlow</h2>
        <p>TaskFlow — учебная система управления проектами и задачами. В ней можно распределять работу между участниками, менять статусы, вести обсуждения и отслеживать прогресс. Стенд предназначен для ручного и автоматизированного тестирования.</p>
        <p>Данные хранятся в браузере. Для входа доступны роли администратора, тестировщика и наблюдателя с разными правами.</p>
      </div>
    </section>
    <div className="legend-grid">
      <section className="panel legend-card">
        <span className="stat-icon violet"><Target size={19}/></span>
        <h2>Задача студента</h2>
        <p>Изучите интерфейс, проверьте основные сценарии и найдите отклонения от ожидаемого поведения.</p>
        <ol>
          <li>Войдите под разными ролями и проверьте доступные действия.</li>
          <li>Создайте задачу, измените её поля, добавьте комментарий и переместите карточку на доске.</li>
          <li>Проверьте поиск, фильтры, сортировку и сохранение данных после обновления страницы.</li>
        </ol>
      </section>
      <section className="panel legend-card">
        <span className="stat-icon mint"><Flag size={19}/></span>
        <h2>Ожидаемый результат</h2>
        <p>Подготовьте набор проверок и отчёт о найденных дефектах.</p>
        <ul>
          <li>Для каждой проверки укажите шаги и ожидаемый результат.</li>
          <li>Для дефекта запишите условия, шаги воспроизведения, фактический и ожидаемый результат.</li>
          <li>Приложите подтверждение и укажите приоритет дефекта.</li>
        </ul>
      </section>
      <section className="panel legend-card">
        <span className="stat-icon blue"><FlaskConical size={19}/></span>
        <h2>Автоматизация</h2>
        <p>Автоматизируйте выбранные сценарии входа, работы с задачами и фильтрами. Используйте стабильные атрибуты <code>data-testid</code> для поиска элементов.</p>
      </section>
      <section className="panel legend-card">
        <span className="stat-icon peach"><ClipboardList size={19}/></span>
        <h2>Начало работы</h2>
        <p>Откройте обзор, чтобы увидеть статистику, или перейдите к доске для проверки карточек.</p>
        <div className="legend-links">
          <Link className="btn secondary" to="/dashboard">К обзору</Link>
          <Link className="btn primary" to="/kanban">Открыть доску</Link>
        </div>
      </section>
    </div>
  </article>;
}

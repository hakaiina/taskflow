import { useState, type DragEvent } from 'react';
import { Activity as ActivityIcon, ArrowDownUp, ArrowRight, ArrowUpRight, Bug, CheckCircle2, CircleDashed, Clock3, Folder, Globe2, LayoutList, MessageSquare, Plus, Search, Smartphone, Sparkles } from 'lucide-react';
import { ru } from './locale';
import { isOverdue, priorities, statuses, taskKey, timestamp, users, type Database, type Project, type Status, type Task, type User } from './data';
import { Avatar, Due, Priority, Select, StatusPill, statusClass } from './ui';

export const displayTitle = (task: Task) => task.title || 'Задача без названия';
const kindIcon = { task: Plus, project: Folder, comment: MessageSquare, move: CheckCircle2 };
const typeIcon = { Task: CheckCircle2, Bug, Feature: Sparkles };
const projectIcon = { web: Globe2, mobile: Smartphone, crm: LayoutList };
export function ProjectGlyph({ project }: { project: Project }) {
  const Icon = projectIcon[project.id as keyof typeof projectIcon] ?? Folder;
  return <span className={'project-glyph ' + project.color}><Icon size={20}/></span>;
}

export function Dashboard({ db, user, open, onBoard }: {
  db: Database; user: User; open: (task: Task) => void; onBoard: (status?: Status) => void;
}) {
  const counts = statuses.map(status => db.tasks.filter(task => task.status === status).length);
  const completed = db.tasks.filter(task => task.status === 'Done' && task.type !== 'Bug').length;
  const stats = [
    { label: 'Total tasks', count: db.tasks.length, icon: LayoutList, color: 'violet' },
    { label: 'To Do', count: counts[0], icon: CircleDashed, color: 'blue' },
    { label: 'In Progress', count: counts[1], icon: Clock3, color: 'peach' },
    { label: 'Completed', count: completed, icon: CheckCircle2, color: 'mint' },
  ];
  const remaining = db.tasks.length - counts[2];
  return <>
    <section className="hero">
      <div className="hero-decoration" aria-hidden="true"><div className="art-grid"/><div className="orbit o1"/><div className="orbit o2"/><div className="orbit o3"/><span className="hero-mark"><LayersIcon/></span></div>
      <div className="hero-content">
        <time dateTime={new Date().toISOString()}>{new Intl.DateTimeFormat('ru-RU', {weekday:'long', month:'long', day:'numeric'}).format(new Date())}</time>
        <h1>С возвращением, {user.name.split(' ')[0]}!</h1>
        <p>{remaining ? 'Открытых задач: ' + remaining + ' · Проектов: ' + db.projects.length : 'Все задачи завершены.'}</p>
        <button className="btn hero-btn" onClick={() => onBoard()}>Открыть доску <ArrowUpRight size={16}/></button>
      </div>
    </section>
    <section className="stats" aria-label="Статистика задач">
      {stats.map((stat, index) => <button key={stat.label} className="stat" onClick={() => onBoard(statuses[index - 1])}>
        <div><span className={'stat-icon ' + stat.color}><stat.icon size={19}/></span><ArrowUpRight size={16} className="stat-arrow"/></div>
        <b>{stat.count}</b><span>{ru(stat.label)}</span>
      </button>)}
    </section>
    <div className="dashboard-body">
      <section className="panel recent">
        <header className="panel-head"><div><h2>Последние задачи</h2><p>Недавно созданные задачи</p></div><button className="text-btn" onClick={() => onBoard()}>Смотреть доску <ArrowRight size={15}/></button></header>
        <TaskTable tasks={[...db.tasks].sort((a,b) => b.created - a.created || b.id - a.id).slice(0, 6)} projects={db.projects} open={open} compact/>
      </section>
      <section className="panel activity">
        <header className="panel-head"><div><h2>Активность</h2><p>Последние изменения</p></div><ActivityIcon size={17} className="muted"/></header>
        <ol>{db.activity.slice(0, 6).map(item => {
          const Icon = kindIcon[item.kind];
          return <li key={item.id}><span className={'activity-icon ' + item.kind}><Icon size={15}/></span><div><p><strong>{users.find(user => user.id === item.actor)?.name}</strong> {ru(item.action)} <b>{item.subject}</b></p><time dateTime={new Date(item.at).toISOString()}>{timestamp(item.at)}</time></div></li>;
        })}</ol>
      </section>
    </div>
  </>;
}
function LayersIcon() {
  return <LayoutList size={57} strokeWidth={1.4}/>;
}
export function Empty({ title = 'Задачи не найдены', description = 'Измените запрос или фильтры.' }: { title?: string; description?: string }) {
  return <div className="empty"><span><Search size={22}/></span><h3>{title}</h3><p>{description}</p></div>;
}
export function TaskTable({ tasks, projects, open, compact = false }: { tasks: Task[]; projects: Project[]; open: (task: Task) => void; compact?: boolean }) {
  if (!tasks.length) return <Empty/>;
  return <div className="table-scroll"><table className={compact ? 'compact' : ''}>
    <caption className="sr-only">{compact ? 'Последние задачи' : 'Список задач'}</caption>
    <thead><tr><th>Задача</th>{!compact && <th>Проект</th>}<th>Статус</th>{!compact && <><th>Приоритет</th><th>Исполнитель</th></>}<th>Срок</th></tr></thead>
    <tbody>{tasks.map(task => {
      const Icon = typeIcon[task.type];
      return <tr key={task.id}>
        <td><button className="task-link" onClick={() => open(task)}><span className={'task-kind ' + task.type.toLowerCase()}><Icon size={15}/></span><span><b>{displayTitle(task)}</b><small>{taskKey(task.id)}</small></span></button></td>
        {!compact && <td>{projects.find(project => project.id === task.project)?.name}</td>}
        <td><StatusPill status={task.status}/></td>
        {!compact && <><td><Priority value={task.priority}/></td><td><span className="person"><Avatar id={task.assignee}/>{users.find(user => user.id === task.assignee)?.name ?? 'Не назначен'}</span></td></>}
        <td><Due task={task}/></td>
      </tr>;
    })}</tbody>
  </table></div>;
}
export function ProjectList({ db, open }: { db: Database; open: (project: Project) => void }) {
  if (!db.projects.length) return <div className="panel"><Empty title="Проектов пока нет" description="Созданные проекты появятся здесь."/></div>;
  return <div className="projects-grid">{db.projects.map(project => {
    const tasks = db.tasks.filter(task => task.project === project.id);
    const done = tasks.filter(task => task.status === 'Done').length;
    const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
    return <button key={project.id} className="project-card panel" onClick={() => open(project)}>
      <div className="project-card-top"><ProjectGlyph project={project}/><ArrowUpRight size={18}/></div>
      <h2>{project.name}</h2><p>{project.description || 'Нет описания'}</p>
      <div className="progress-label"><span>{tasks.length} {'задач'}</span><b>{percent}% выполнено</b></div>
      <progress value={percent} max={100} aria-label={project.name + ' · прогресс'}/><small>Выполнено {done} из {tasks.length}</small>
    </button>;
  })}</div>;
}

export function TaskCollection({ tasks, projects, open, mode, canWrite, create, move, initialStatus, ghosts = [], stale = {}, held = {} }: {
  tasks: Task[]; projects: Project[]; open: (task: Task) => void; mode: 'board' | 'mine' | 'project';
  canWrite: boolean; create: (status?: Status) => void; move: (id: number, status: Status) => void;
  initialStatus?: Status; ghosts?: Task[]; stale?: Partial<Record<Status, number>>; held?: Record<number, Status>;
}) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<Status | ''>(initialStatus ?? '');
  const [priority, setPriority] = useState('');
  const [project, setProject] = useState('');
  const [sort, setSort] = useState('new');
  const [dragging, setDragging] = useState<number>();
  const [target, setTarget] = useState<Status>();
  const onBoard = mode === 'board';
  const data = onBoard ? [...tasks.map(task => held[task.id] ? {...task, status: held[task.id]} : task), ...ghosts] : [...tasks];
  const visible = data.filter(task =>
    task.title.toLowerCase().includes(query.trim().toLowerCase()) &&
    (!status || task.status === status) &&
    (!project || task.project === project) &&
    (!priority || task.priority === priority || (priority === 'High' && task.priority === 'Medium' && isOverdue(task)))
  ).sort((a,b) => {
    if (sort === 'due-asc' || sort === 'due-desc') {
      if (!a.due || !b.due) return Number(!a.due) - Number(!b.due);
      return sort === 'due-asc' ? b.due.localeCompare(a.due) : a.due.localeCompare(b.due);
    }
    return b.created - a.created || b.id - a.id;
  });
  const active = query || status || priority || project || sort !== 'new';
  function reset() { setQuery(''); setStatus(''); setPriority(''); setProject(''); setSort('new'); }
  function drop(event: DragEvent, next: Status) {
    event.preventDefault();
    if (canWrite && dragging !== undefined) move(dragging, next);
    setDragging(undefined);
    setTarget(undefined);
  }
  return <>
    {mode === 'mine' && <nav className="tabs" aria-label="Статусы моих задач">{(['', ...statuses] as const).map(item => <button key={item} aria-pressed={status === item} className={status === item ? 'selected' : ''} onClick={() => setStatus(item)}>{item ? ru(item) : 'Все'}</button>)}</nav>}
    <div className="filters">
      <label className="search"><Search size={17}/><input aria-label="Поиск задач" data-testid="task-search" placeholder="Поиск задач…" value={query} onChange={event => setQuery(event.target.value)}/></label>
      {mode !== 'mine' && <Select label="Фильтр по статусу" value={status} onChange={event => setStatus(event.target.value as Status | '')}><option value="">Все статусы</option>{statuses.map(item => <option key={item} value={item}>{ru(item)}</option>)}</Select>}
      <Select label="Фильтр по приоритету" value={priority} onChange={event => setPriority(event.target.value)}><option value="">Все приоритеты</option>{priorities.map(item => <option key={item} value={item}>{ru(item)}</option>)}</Select>
      {mode !== 'project' && <Select label="Фильтр по проекту" value={project} onChange={event => setProject(event.target.value)}><option value="">Все проекты</option>{projects.map(item => <option value={item.id} key={item.id}>{item.name}</option>)}</Select>}
      <span className="sort"><ArrowDownUp size={15}/><Select label="Сортировка задач" value={sort} onChange={event => setSort(event.target.value)}><option value="new">Сначала новые</option><option value="due-asc">Срок · сначала ранние</option><option value="due-desc">Срок · сначала поздние</option></Select></span>
      {active && <button className="text-btn clear" onClick={reset}>Сбросить фильтры</button>}
    </div>
    {!onBoard ? <div className="panel"><TaskTable open={open} tasks={visible} projects={projects}/></div> :
      <div className="board">{(status ? [status] : statuses).map(column => {
        const cards = visible.filter(task => task.status === column);
        return <section key={column} data-testid="kanban-column" data-status={column} aria-label={ru(column)}
          className={'column ' + statusClass(column) + (target === column ? ' drop-target' : '')}
          onDragOver={event => { if (dragging !== undefined) {event.preventDefault(); event.dataTransfer.dropEffect = 'move'; setTarget(column);} }}
          onDrop={event => drop(event, column)}>
          <header><span className="column-dot"/><h2>{ru(column)}</h2><span className="count">{!active && stale[column] !== undefined ? stale[column] : cards.length}</span>
          {canWrite && <button className="icon-btn" onClick={() => create(column)} aria-label={'Создать задачу в колонке «' + ru(column) + '»'}><Plus size={18}/></button>}</header>
          {cards.map(task => {
            const ghost = ghosts.some(item => item.id === task.id);
            return <button type="button" className={'task-card motion-safe:hover:-translate-y-px ' + (dragging === task.id ? 'dragging' : '')} data-testid="task-card" data-task-id={taskKey(task.id)} key={task.id}
              draggable={canWrite && !ghost}
              onDragStart={event => { event.dataTransfer.setData('text/plain', taskKey(task.id)); event.dataTransfer.effectAllowed = 'move'; setDragging(task.id); }}
              onDragEnd={() => {setDragging(undefined); setTarget(undefined);}}
              onClick={() => open(task)}>
              <div><span>{taskKey(task.id)}</span><Priority value={task.priority}/></div>
              <strong className={task.title.length > 100 && !/\s/.test(task.title) ? 'long-title' : ''}>{displayTitle(task)}</strong>
              <small>{projects.find(project => project.id === task.project)?.name ?? 'Неизвестный проект'}</small>
              <footer><Due task={task} board/><Avatar id={task.assignee}/></footer>
            </button>;
          })}
          {!cards.length && <p className="column-empty">Нет задач</p>}
        </section>;
      })}</div>}
  </>;
}


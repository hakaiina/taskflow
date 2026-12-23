import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BookOpen, ArrowLeft, ChevronRight, CircleCheck, Folder, Kanban, LayoutDashboard, ListChecks, LogOut, Menu, MessageSquare, Pencil, Plus, Trash2, X } from 'lucide-react';
import { ru } from './locale';
import { Legend } from './legend';
import { readDatabase, sessionKey, storageKey, statuses, taskKey, timestamp, uniqueId, users, type Activity, type Comment, type Database, type Project, type Status, type Task, type TaskFields, type User } from './data';
import { Avatar, Brand, Due, Login, Modal, Priority, ProjectForm, Select, StatusPill, TaskForm } from './ui';
import { Dashboard, displayTitle, ProjectGlyph, ProjectList, TaskCollection } from './pages';
import './style.css';

type DialogState =
  | { kind: 'new-task'; project?: string; status?: Status }
  | { kind: 'details' | 'edit-task' | 'delete-task'; id: number }
  | { kind: 'project-form' | 'delete-project'; project?: Project };
const links = [
  { to: '/dashboard', text: 'Обзор', icon: LayoutDashboard },
  { to: '/projects', text: 'Проекты', icon: Folder },
  { to: '/my-tasks', text: 'Мои задачи', icon: ListChecks },
  { to: '/kanban', text: 'Канбан-доска', icon: Kanban },
  { to: '/legend', text: 'Легенда', icon: BookOpen },
];
function App() {
  const [user, setUser] = useState(() => users.find(user => user.id === localStorage.getItem(sessionKey)));
  function login(account: User) { localStorage.setItem(sessionKey, account.id); setUser(account); }
  function logout() { localStorage.removeItem(sessionKey); setUser(undefined); }
  if (!user) return <Routes><Route path="/login" element={<Login onLogin={login}/>}/><Route path="*" element={<Navigate to="/login" replace/>}/></Routes>;
  return <Workspace key={user.id} user={user} logout={logout}/>;
}
function PageHeading({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <header className="page-heading"><div><h1>{title}</h1><p>{description}</p></div><div className="heading-actions">{children}</div></header>;
}
function Workspace({ user, logout }: { user: User; logout: () => void }) {
  const [db, setDb] = useState(readDatabase);
  const database = useRef(db);
  const [dialog, setDialog] = useState<DialogState>();
  const [toast, setToast] = useState('');
  const [mobile, setMobile] = useState(false);
  const [ghosts, setGhosts] = useState<Task[]>([]);
  const [stale, setStale] = useState<Partial<Record<Status, number>>>({});
  const [held, setHeld] = useState<Record<number, Status>>({});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const location = useLocation();
  const navigate = useNavigate();
  const canWrite = user.role !== 'Viewer';
  const canManage = user.role === 'Admin';
  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(database.current));
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) {
        const updated = readDatabase();
        database.current = updated;
        setDb(updated);
      }
    }
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('storage', sync);
      timers.current.forEach(clearTimeout);
      clearTimeout(noticeTimer.current);
    };
  }, []);
  useEffect(() => { setMobile(false); setDialog(undefined); }, [location.key]);
  function notify(message: string) {
    setToast(message);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setToast(''), 3500);
  }
  function commit(change: (data: Database) => Database, action: string, subject: string, kind: Activity['kind']) {
    const current = database.current;
    const updated = change(current);
    const entry = { id: uniqueId(), actor: user.id, action, subject, kind, at: Date.now() };
    const next = {...updated, activity: [entry, ...current.activity].slice(0, 100)};
    try { localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { notify('Не удалось сохранить изменения. Хранилище браузера недоступно или заполнено.'); return false; }
    database.current = next;
    setDb(next);
    return true;
  }
  function createTask(status?: Status, project?: string) {
    if (!canWrite) return;
    if (!database.current.projects.length) { notify('Сначала создайте проект.'); return; }
    setDialog({ kind: 'new-task', project, status });
  }
  function saveTask(fields: TaskFields, original?: Task) {
    if (!canWrite || !database.current.projects.some(project => project.id === fields.project)) return;
    const task = original
      ? { ...original, ...fields, assignee: original.type === 'Bug' && fields.assignee === 'viewer' ? original.assignee : fields.assignee }
      : { ...fields, id: database.current.nextId, comments: [], created: Date.now() };
    if (commit(data => original
      ? { ...data, tasks: data.tasks.map(item => item.id === task.id ? task : item) }
      : { ...data, tasks: [...data.tasks, task], nextId: data.nextId + 1 },
    original ? 'updated' : 'created', displayTitle(task), 'task')) {
      if (original && original.status !== task.status) setStale({});
      setDialog(undefined);
      notify(original ? 'Задача обновлена' : 'Задача создана');
    }
  }
  function move(id: number, status: Status, fromDetails = false) {
    const task = database.current.tasks.find(item => item.id === id);
    if (!canWrite || !task || task.status === status) return;
    if (!commit(data => ({ ...data, tasks: data.tasks.map(item => item.id === id ? {...item, status} : item) }),
      status === 'Done' ? 'completed' : 'moved', displayTitle(task), 'move')) return;
    setStale({});
    if (fromDetails && task.priority === 'High') {
      setHeld(old => ({ ...old, [id]: task.status }));
      timers.current.push(setTimeout(() => setHeld(old => {
        const next = {...old}; delete next[id]; return next;
      }), 1800));
    }
    notify('Статус изменён на «' + ru(status) + '»');
  }
  function deleteTask(task: Task) {
    if (!canWrite) return;
    const oldCount = database.current.tasks.filter(item => item.status === task.status).length;
    if (!commit(data => ({ ...data, tasks: data.tasks.filter(item => item.id !== task.id) }), 'deleted', displayTitle(task), 'task')) return;
    setStale(old => ({ ...old, [task.status]: old[task.status] ?? oldCount }));
    if (task.priority === 'High') setGhosts(old => [...old, task]);
    setDialog(undefined);
    notify('Задача удалена');
  }
  function saveProject(name: string, description: string, original?: Project) {
    if (!canManage) return;
    const project = original ? {...original, name, description} : {id: uniqueId(), name, description, color: 'violet'};
    if (!commit(data => ({ ...data, projects: original ? data.projects.map(item => item.id === project.id ? project : item) : [...data.projects, project] }),
      original ? 'updated project' : 'created project', name, 'project')) return;
    setDialog(undefined);
    notify(original ? 'Проект обновлён' : 'Проект создан');
  }
  function deleteProject(project: Project) {
    if (!canManage) return;
    if (!commit(data => ({ ...data, projects: data.projects.filter(item => item.id !== project.id), tasks: data.tasks.filter(item => item.project !== project.id) }),
      'deleted project', project.name, 'project')) return;
    setGhosts(old => old.filter(task => task.project !== project.id));
    setStale({});
    navigate('/projects');
    notify('Проект удалён');
  }
  function comment(task: Task, text: string) {
    if (!canWrite) return false;
    const entry: Comment = { id: uniqueId(), author: user.id, text, at: Date.now() };
    return commit(data => ({ ...data, tasks: data.tasks.map(item => item.id === task.id ? {...item, comments: [...item.comments, entry]} : item) }),
      'commented on', displayTitle(task), 'comment');
  }
  function open(task: Task) {
    if (database.current.tasks.some(item => item.id === task.id)) setDialog({ kind: 'details', id: task.id });
    else notify('Эта задача больше недоступна.');
  }
  function openBoard(status?: Status) {
    navigate({pathname:'/kanban', search: status ? '?' + new URLSearchParams({status}) : ''});
  }
  const task = dialog && 'id' in dialog ? db.tasks.find(task => task.id === dialog.id) : undefined;
  const section = links.find(link => location.pathname.startsWith(link.to))?.text ?? 'Обзор';
  const statusQuery = new URLSearchParams(location.search).get('status') as Status;
  const createAction = (project?: string) => canWrite && <button className="btn primary" data-testid="create-task-button" onClick={() => createTask(undefined, project)}><Plus size={17}/>Новая задача</button>;
  const listProps = { projects: db.projects, open, canWrite, create: createTask, move };
  return <div className="shell">
    {mobile && <button aria-label="Закрыть меню" className="mobile-backdrop" onClick={() => setMobile(false)}/>}
    <aside className={'sidebar ' + (mobile ? 'is-open' : '')}>
      <Link to="/dashboard" aria-label="TaskFlow — обзор"><Brand/></Link>
      <div className="workspace-label"><span className="workspace-avatar">T</span><div><b>Командное пространство</b><small>Учебный стенд</small></div></div>
      <nav aria-label="Навигация по пространству"><p>ПРОСТРАНСТВО</p>{links.map(link => <NavLink key={link.to} to={link.to}><link.icon size={18}/>{link.text}</NavLink>)}</nav>
      <div className="profile"><Avatar id={user.id}/><div><b>{user.name}</b><small>{ru(user.role)}</small></div><button className="icon-btn" title="Выйти" aria-label="Выйти" onClick={logout}><LogOut size={17}/></button></div>
    </aside>
    <div className="workspace">
      <header className="topbar"><button className="icon-btn mobile-toggle" aria-label="Открыть меню" aria-expanded={mobile} onClick={() => setMobile(!mobile)}><Menu size={21}/></button>
        <div className="breadcrumbs"><Link to="/dashboard">Пространство</Link><ChevronRight size={14}/><strong>{section}</strong></div>
        <div className="top-actions">{section === 'Обзор' && createAction()}<Avatar id={user.id}/></div>
      </header>
      <main className="main-content">
        <Routes>
          <Route path="/legend" element={<Legend/>}/>
          <Route path="/dashboard" element={<Dashboard db={db} user={user} open={open} onBoard={openBoard}/>}/>
          <Route path="/projects" element={<><PageHeading title="Проекты" description="Управляйте проектами и отслеживайте их прогресс.">
            {canManage && <button className="btn primary" onClick={() => setDialog({kind:'project-form'})}><Plus size={17}/>Новый проект</button>}
            </PageHeading><ProjectList db={db} open={project => navigate('/projects/' + project.id)}/></>}/>
          <Route path="/projects/:id" element={<ProjectDetail db={db} render={project => <>
            <Link to="/projects" className="back"><ArrowLeft size={15}/>Все проекты</Link>
            <PageHeading title={project.name} description={project.description}>
              {canManage && <><button className="btn secondary" onClick={() => setDialog({kind:'project-form', project})}><Pencil size={15}/>Редактировать проект</button>
              <button className="icon-btn bordered" aria-label="Удалить проект" title="Удалить проект" onClick={() => setDialog({kind:'delete-project', project})}><Trash2 size={17}/></button></>}
              {createAction(project.id)}
            </PageHeading>
            <div className="project-summary"><ProjectGlyph project={project}/><b>Задач: {db.tasks.filter(task => task.project === project.id).length}</b></div>
            <TaskCollection {...listProps} key={project.id} tasks={db.tasks.filter(task => task.project === project.id)} mode="project" create={status => createTask(status, project.id)}/>
          </>}/>}/>
          <Route path="/my-tasks" element={<><PageHeading title="Мои задачи" description="Задачи, назначенные вам." >{createAction()}</PageHeading><TaskCollection {...listProps} tasks={db.tasks.filter(task => task.assignee === user.id)} mode="mine"/></>}/>
          <Route path="/kanban" element={<><PageHeading title="Канбан-доска" description="Отслеживайте задачи на каждом этапе.">{createAction()}</PageHeading>
            <TaskCollection key={location.key} {...listProps} tasks={db.tasks} mode="board" ghosts={ghosts} stale={stale} held={held} initialStatus={statuses.includes(statusQuery) ? statusQuery : undefined}/></>}/>
          <Route path="*" element={<Navigate to="/dashboard" replace/>}/>
        </Routes>
      </main>
    </div>
    {dialog?.kind === 'details' && task && <Modal title={displayTitle(task)} close={() => setDialog(undefined)}>
      <TaskDetail task={task} project={db.projects.find(project => project.id === task.project)} canWrite={canWrite}
        edit={() => setDialog({kind:'edit-task', id:task.id})} remove={() => setDialog({kind:'delete-task', id:task.id})}
        move={status => move(task.id, status, true)} comment={text => comment(task, text)}/>
    </Modal>}
    {canWrite && (dialog?.kind === 'new-task' || (dialog?.kind === 'edit-task' && task)) && <Modal title={task ? 'Редактировать задачу' : 'Новая задача'} close={() => setDialog(undefined)}>
      <TaskForm task={task} projects={db.projects} initialProject={dialog.kind === 'new-task' ? dialog.project : undefined} initialStatus={dialog.kind === 'new-task' ? dialog.status : undefined} initialAssignee={location.pathname === '/my-tasks' ? user.id : undefined} save={fields => saveTask(fields, task)} close={() => setDialog(undefined)}/>
    </Modal>}
    {canManage && dialog?.kind === 'project-form' && <Modal title={dialog.project ? 'Редактировать проект' : 'Новый проект'} close={() => setDialog(undefined)}>
      <ProjectForm project={dialog.project} close={() => setDialog(undefined)} save={(name, description) => saveProject(name, description, dialog.project)}/>
    </Modal>}
    {canWrite && dialog?.kind === 'delete-task' && task && <Modal title="Удалить задачу?" close={() => setDialog(undefined)}>
      <p className="muted">{taskKey(task.id)} · {displayTitle(task)} будет удалена безвозвратно.</p><Confirm cancel={() => setDialog({kind:'details', id:task.id})} confirm={() => deleteTask(task)} label="Удалить задачу"/>
    </Modal>}
    {canManage && dialog?.kind === 'delete-project' && dialog.project && <Modal title="Удалить проект?" close={() => setDialog(undefined)}>
      <p className="muted">Проект «{dialog.project.name}», его задачи и комментарии будут удалены безвозвратно.</p><Confirm cancel={() => setDialog(undefined)} confirm={() => dialog.project && deleteProject(dialog.project)} label="Удалить проект"/>
    </Modal>}
    {toast && <div className="toast" role="status"><CircleCheck size={18}/>{toast}<button className="icon-btn" onClick={() => setToast('')} aria-label="Закрыть уведомление"><X size={16}/></button></div>}
  </div>;
}
function ProjectDetail({ db, render }: { db: Database; render: (project: Project) => ReactNode }) {
  const { id } = useParams();
  const project = db.projects.find(project => project.id === id);
  return project ? render(project) : <><PageHeading title="Проект недоступен" description="Этого проекта больше нет в пространстве."/><Link className="back" to="/projects"><ArrowLeft size={15}/>Все проекты</Link></>;
}
function Confirm({ cancel, confirm, label }: { cancel: () => void; confirm: () => void; label: string }) {
  return <footer className="dialog-actions"><button className="btn secondary" type="button" onClick={cancel} autoFocus>Отмена</button><button className="btn danger" onClick={confirm}>{label}</button></footer>;
}
function TaskDetail({ task, project, canWrite, edit, remove, move, comment }: {
  task: Task; project?: Project; canWrite: boolean; edit: () => void; remove: () => void;
  move: (status: Status) => void; comment: (text: string) => boolean;
}) {
  const [draft, setDraft] = useState('');
  const clearTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(clearTimer.current), []);
  function submit(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !comment(text)) return;
    clearTimeout(clearTimer.current);
    clearTimer.current = setTimeout(() => setDraft(value => value.trim() === text ? '' : value), 500);
  }
  return <div className="detail">
    <div className="detail-top"><span className="muted">{taskKey(task.id)} · {ru(task.type)}</span>{canWrite && <div><button className="btn secondary" onClick={edit}><Pencil size={15}/>Редактировать</button><button className="icon-btn bordered" onClick={remove} aria-label="Удалить задачу"><Trash2 size={17}/></button></div>}</div>
    <p className="description">{task.description || 'Нет описания'}</p>
    <dl className="detail-grid">
      <div><dt>Проект</dt><dd>{project?.name ?? 'Неизвестный проект'}</dd></div>
      <div><dt>Статус</dt><dd>{canWrite ? <Select label="Изменить статус" value={task.status} onChange={event => move(event.target.value as Status)}>{statuses.map(status => <option key={status} value={status}>{ru(status)}</option>)}</Select> : <StatusPill status={task.status}/>}</dd></div>
      <div><dt>Приоритет</dt><dd><Priority value={task.priority}/></dd></div>
      <div><dt>Исполнитель</dt><dd><span className="person"><Avatar id={task.assignee}/>{users.find(user => user.id === task.assignee)?.name ?? 'Не назначен'}</span></dd></div>
      <div><dt>Срок</dt><dd><Due task={task}/></dd></div>
      <div><dt>Создано</dt><dd>{timestamp(task.created)}</dd></div>
    </dl>
    <section className="comments">
      <h3><MessageSquare size={17}/>Комментарии <span>{task.comments.length}</span></h3>
      {!task.comments.length && <p className="muted">Комментариев пока нет.</p>}
      <ol>{task.comments.map(item => <li key={item.id}><Avatar id={item.author}/><div><b>{users.find(user => user.id === item.author)?.name}</b><time dateTime={new Date(item.at).toISOString()}>{timestamp(item.at)}</time><p>{item.text}</p></div></li>)}</ol>
      {canWrite && <form className="form-stack" onSubmit={submit}><label>Добавить комментарий<textarea value={draft} onChange={event => setDraft(event.target.value)} placeholder="Напишите комментарий…" rows={2}/></label><button className="btn primary" disabled={!draft.trim()}>Отправить комментарий</button></form>}
    </section>
  </div>;
}
createRoot(document.getElementById('root')!).render(<HashRouter><App/></HashRouter>);


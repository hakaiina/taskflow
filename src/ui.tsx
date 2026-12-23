import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, CalendarDays, Check, ChevronDown, Eye, EyeOff, Flag, Layers3, X } from 'lucide-react';
import { ru } from './locale';
import { formatDue, isOverdue, priorities, statuses, taskKey, types, users, type Project, type Status, type Task, type TaskFields, type User } from './data';

export function Brand() {
  return <div className="brand"><span className="brand-icon"><Layers3 size={21}/></span>TaskFlow</div>;
}
export function Avatar({ id }: { id: string }) {
  const user = users.find(user => user.id === id);
  return <span className={'avatar ' + (user?.color ?? '')} title={user?.name ?? 'Не назначен'} aria-label={user?.name ?? 'Не назначен'}>{user?.initials ?? '–'}</span>;
}
export function StatusPill({ status }: { status: Status }) {
  return <span className={'pill status ' + statusClass(status)}><i/>{ru(status)}</span>;
}
export const statusClass = (status: Status) => status === 'Done' ? 'green' : status === 'In Progress' ? 'purple' : 'neutral';
export function Priority({ value }: { value: TaskFields['priority'] }) {
  const Icon = value === 'High' ? ArrowUp : value === 'Low' ? ArrowDown : Flag;
  return <span className={'priority ' + value.toLowerCase()}><Icon size={13}/>{ru(value)}</span>;
}
export function Due({ task, board = false }: { task: Task; board?: boolean }) {
  return <span className={'due ' + (isOverdue(task) ? 'late' : '')}><CalendarDays size={13}/>{formatDue(task.due, task.type, board)}</span>;
}
export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} aria-labelledby="modal-title" onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="dialog-content">
      <header className="dialog-head"><h2 id="modal-title">{title}</h2><button className="icon-btn" type="button" aria-label="Закрыть окно" onClick={close}><X size={20}/></button></header>
      {children}
    </div>
  </dialog>;
}
export function Select({ label, children, ...props }: React.ComponentProps<'select'> & { label?: string }) {
  return <span className="select-wrap"><select aria-label={label} {...props}>{children}</select><ChevronDown size={14} aria-hidden="true"/></span>;
}
export function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  function submit(e: FormEvent) {
    e.preventDefault();
    const user = users.find(user => user.id + '@taskflow.local' === email.trim().toLowerCase() && user.password === password);
    if (user) onLogin(user);
    else setError('Неверная почта или пароль.');
  }
  return <main className="login">
    <section className="login-main">
      <Brand/>
      <div className="login-form">
        <h1>С возвращением!</h1><p className="muted">Войдите в рабочее пространство TaskFlow.</p>
        <form onSubmit={submit} className="form-stack">
          <label>Электронная почта<input data-testid="login-email" type="email" placeholder="you@taskflow.local" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)}/></label>
          <label>Пароль<span className="password"><input data-testid="login-password" type={visible ? 'text' : 'password'} placeholder="Введите пароль" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)}/><button type="button" className="icon-btn" onClick={() => setVisible(!visible)} aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}>{visible ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button data-testid="login-submit" className="btn primary">Войти <ArrowRight size={17}/></button>
        </form>
        <div className="demo"><span>Тестовые учётные записи</span><div>{users.map(user => <button key={user.id} type="button" className="btn secondary" onClick={() => {setEmail(user.id + '@taskflow.local'); setPassword(user.password); setError('');}}><Avatar id={user.id}/>{ru(user.role)}</button>)}</div></div>
      </div>
      <footer>TaskFlow · Учебное пространство</footer>
    </section>
    <aside className="login-art">
      <div className="art-grid"/><div className="orbit o1"/><div className="orbit o2"/><div className="orbit o3"/>
      <div className="login-art-inner">
        <div className="art-mark"><Layers3 size={50} strokeWidth={1.6}/></div>
        <div className="art-tasks" aria-hidden="true">
          <div><span className="art-check"><Check size={17}/></span><i/><b/></div>
          <div><span className="art-check hollow"/><i/><b/></div>
          <div><span className="art-check hollow"/><i/><b/></div>
        </div>
        <h2>Управляйте<br/>задачами.</h2><p>Планируйте проекты, распределяйте задачи и отслеживайте работу в одном пространстве.</p>
      </div>
    </aside>
  </main>;
}
export function TaskForm({ task, initialProject, initialStatus, initialAssignee, projects, save, close }: {
  task?: Task; initialProject?: string; initialStatus?: Status; initialAssignee?: string; projects: Project[];
  save: (fields: TaskFields) => void; close: () => void;
}) {
  const [error, setError] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget)) as TaskFields;
    if (!fields.title.trim() && (task || fields.type !== 'Feature')) {
      setError('Введите название задачи.');
      return;
    }
    save({ ...fields, title: fields.title.trim(), description: fields.description.trim() });
  }
  return <form className="form-stack" onSubmit={submit}>
    {task && <p className="muted task-form-id">{taskKey(task.id)}</p>}
    <label>Название<input autoFocus data-testid="task-title" name="title" placeholder="Что нужно сделать?" defaultValue={task?.title}/></label>
    <label>Описание<textarea name="description" rows={3} placeholder="Добавьте описание или критерии приёмки…" defaultValue={task?.description}/></label>
    <div className="field-grid">
      <label>Проект<Select label="Проект" name="project" defaultValue={task?.project ?? initialProject ?? projects[0]?.id}>{projects.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}</Select></label>
      <label>Тип<Select label="Тип" name="type" defaultValue={task?.type ?? 'Task'}>{types.map(type => <option key={type} value={type}>{ru(type)}</option>)}</Select></label>
      <label>Статус<Select label="Статус" data-testid="task-status" name="status" defaultValue={task?.status ?? initialStatus ?? 'To Do'}>{statuses.map(status => <option key={status} value={status}>{ru(status)}</option>)}</Select></label>
      <label>Приоритет<Select label="Приоритет" data-testid="task-priority" name="priority" defaultValue={task?.priority ?? 'Medium'}>{priorities.map(priority => <option key={priority} value={priority}>{ru(priority)}</option>)}</Select></label>
      <label>Исполнитель<Select label="Исполнитель" data-testid="task-assignee" name="assignee" defaultValue={task?.assignee ?? initialAssignee ?? ''}><option value="">Не назначен</option>{users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}</Select></label>
      <label>Срок<input name="due" type="date" defaultValue={task?.due}/></label>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    <footer className="dialog-actions"><button type="button" className="btn secondary" onClick={close}>Отмена</button><button className="btn primary" data-testid="task-submit">{task ? 'Сохранить изменения' : 'Создать задачу'}</button></footer>
  </form>;
}
export function ProjectForm({ project, save, close }: { project?: Project; save: (name: string, description: string) => void; close: () => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input = event.currentTarget.elements.namedItem('name') as HTMLInputElement;
    if (!input.value.trim()) {
      input.setCustomValidity('Введите название проекта.');
      input.reportValidity();
      return;
    }
    save(input.value.trim(), String(data.get('description')).trim());
  }
  return <form className="form-stack" onSubmit={submit}>
    <label>Название<input name="name" autoFocus defaultValue={project?.name} required onInput={e => e.currentTarget.setCustomValidity('')} placeholder="Название проекта"/></label>
    <label>Описание<textarea name="description" defaultValue={project?.description} rows={4} placeholder="Опишите проект"/></label>
    <footer className="dialog-actions"><button className="btn secondary" type="button" onClick={close}>Отмена</button><button className="btn primary">{project ? 'Сохранить изменения' : 'Создать проект'}</button></footer>
  </form>;
}


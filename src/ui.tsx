import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, CalendarDays, Check, ChevronDown, Eye, EyeOff, Flag, Layers3, X } from 'lucide-react';
import { formatDue, isOverdue, priorities, statuses, taskKey, types, users, type Project, type Status, type Task, type TaskFields, type User } from './data';

export function Brand() {
  return <div className="brand"><span className="brand-icon"><Layers3 size={21}/></span>TaskFlow</div>;
}
export function Avatar({ id }: { id: string }) {
  const user = users.find(user => user.id === id);
  return <span className={'avatar ' + (user?.color ?? '')} title={user?.name ?? 'Unassigned'} aria-label={user?.name ?? 'Unassigned'}>{user?.initials ?? '–'}</span>;
}
export function StatusPill({ status }: { status: Status }) {
  return <span className={'pill status ' + statusClass(status)}><i/>{status}</span>;
}
export const statusClass = (status: Status) => status === 'Done' ? 'green' : status === 'In Progress' ? 'purple' : 'neutral';
export function Priority({ value }: { value: TaskFields['priority'] }) {
  const Icon = value === 'High' ? ArrowUp : value === 'Low' ? ArrowDown : Flag;
  return <span className={'priority ' + value.toLowerCase()}><Icon size={13}/>{value}</span>;
}
export function Due({ task, board = false }: { task: Task; board?: boolean }) {
  return <span className={'due ' + (isOverdue(task) ? 'late' : '')}><CalendarDays size={13}/>{formatDue(task.due, task.type, board)}</span>;
}
export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} aria-labelledby="modal-title" onCancel={event => { event.preventDefault(); close(); }} onClick={event => { if (event.target === event.currentTarget) close(); }}>
    <div className="dialog-content">
      <header className="dialog-head"><h2 id="modal-title">{title}</h2><button className="icon-btn" type="button" aria-label="Close dialog" onClick={close}><X size={20}/></button></header>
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
    else setError('Email or password is incorrect.');
  }
  return <main className="login">
    <section className="login-main">
      <Brand/>
      <div className="login-form">
        <h1>Welcome back.</h1><p className="muted">Sign in to your TaskFlow workspace.</p>
        <form onSubmit={submit} className="form-stack">
          <label>Email<input data-testid="login-email" type="email" placeholder="you@taskflow.local" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)}/></label>
          <label>Password<span className="password"><input data-testid="login-password" type={visible ? 'text' : 'password'} placeholder="Enter your password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)}/><button type="button" className="icon-btn" onClick={() => setVisible(!visible)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={17}/> : <Eye size={17}/>}</button></span></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button data-testid="login-submit" className="btn primary">Sign in <ArrowRight size={17}/></button>
        </form>
        <div className="demo"><span>Try a demo account</span><div>{users.map(user => <button key={user.id} type="button" className="btn secondary" onClick={() => {setEmail(user.id + '@taskflow.local'); setPassword(user.password); setError('');}}><Avatar id={user.id}/>{user.role}</button>)}</div></div>
      </div>
      <footer>TaskFlow · Demo workspace</footer>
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
        <h2>Make work<br/>move forward.</h2><p>Plan projects, organize tasks, and see what’s moving in one workspace.</p>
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
      setError('Enter a title for this task.');
      return;
    }
    save({ ...fields, title: fields.title.trim(), description: fields.description.trim() });
  }
  return <form className="form-stack" onSubmit={submit}>
    {task && <p className="muted task-form-id">{taskKey(task.id)}</p>}
    <label>Title<input autoFocus data-testid="task-title" name="title" placeholder="What needs to be done?" defaultValue={task?.title}/></label>
    <label>Description<textarea name="description" rows={3} placeholder="Add context or acceptance criteria…" defaultValue={task?.description}/></label>
    <div className="field-grid">
      <label>Project<Select label="Project" name="project" defaultValue={task?.project ?? initialProject ?? projects[0]?.id}>{projects.map(project => <option value={project.id} key={project.id}>{project.name}</option>)}</Select></label>
      <label>Type<Select label="Type" name="type" defaultValue={task?.type ?? 'Task'}>{types.map(type => <option key={type}>{type}</option>)}</Select></label>
      <label>Status<Select label="Status" data-testid="task-status" name="status" defaultValue={task?.status ?? initialStatus ?? 'To Do'}>{statuses.map(status => <option key={status}>{status}</option>)}</Select></label>
      <label>Priority<Select label="Priority" data-testid="task-priority" name="priority" defaultValue={task?.priority ?? 'Medium'}>{priorities.map(priority => <option key={priority}>{priority}</option>)}</Select></label>
      <label>Assignee<Select label="Assignee" data-testid="task-assignee" name="assignee" defaultValue={task?.assignee ?? initialAssignee ?? ''}><option value="">Unassigned</option>{users.map(user => <option key={user.id} value={user.id}>{user.name}</option>)}</Select></label>
      <label>Due date<input name="due" type="date" defaultValue={task?.due}/></label>
    </div>
    {error && <p className="error" role="alert">{error}</p>}
    <footer className="dialog-actions"><button type="button" className="btn secondary" onClick={close}>Cancel</button><button className="btn primary" data-testid="task-submit">{task ? 'Save changes' : 'Create task'}</button></footer>
  </form>;
}
export function ProjectForm({ project, save, close }: { project?: Project; save: (name: string, description: string) => void; close: () => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const input = event.currentTarget.elements.namedItem('name') as HTMLInputElement;
    if (!input.value.trim()) {
      input.setCustomValidity('Enter a project name.');
      input.reportValidity();
      return;
    }
    save(input.value.trim(), String(data.get('description')).trim());
  }
  return <form className="form-stack" onSubmit={submit}>
    <label>Name<input name="name" autoFocus defaultValue={project?.name} required onInput={e => e.currentTarget.setCustomValidity('')} placeholder="Project name"/></label>
    <label>Description<textarea name="description" defaultValue={project?.description} rows={4} placeholder="Describe this project"/></label>
    <footer className="dialog-actions"><button className="btn secondary" type="button" onClick={close}>Cancel</button><button className="btn primary">{project ? 'Save changes' : 'Create project'}</button></footer>
  </form>;
}


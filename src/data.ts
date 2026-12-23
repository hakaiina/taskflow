import { seedComment, seedDescription, seedProjectDescriptions, seedProjectNames, seedTitles } from './locale';

export const statuses = ['To Do', 'In Progress', 'Done'] as const;
export const priorities = ['Low', 'Medium', 'High'] as const;
export const types = ['Task', 'Bug', 'Feature'] as const;
export type Status = typeof statuses[number];
export type Role = 'Admin' | 'QA' | 'Viewer';
export type TaskFields = {
  title: string; description: string; project: string; status: Status;
  priority: typeof priorities[number]; type: typeof types[number]; assignee: string; due: string;
};
export type Comment = { id: string; author: string; text: string; at: number };
export type Task = TaskFields & { id: number; created: number; comments: Comment[] };
export type Project = { id: string; name: string; description: string; color: string };
export type Activity = { id: string; actor: string; action: string; subject: string; at: number; kind: 'task' | 'project' | 'comment' | 'move' };
export type Database = { tasks: Task[]; projects: Project[]; activity: Activity[]; nextId: number };
export const users = [
  { id: 'admin', name: 'Алекс Морган', role: 'Admin', initials: 'АМ', color: 'violet', password: 'Admin123!' },
  { id: 'qa', name: 'Сэм Ривера', role: 'QA', initials: 'СР', color: 'mint', password: 'Qa123456!' },
  { id: 'viewer', name: 'Джейми Чен', role: 'Viewer', initials: 'ДЧ', color: 'peach', password: 'View123456!' },
] as const;
export type User = typeof users[number];
const projects: Project[] = [
  { id: 'web', name: 'Website Redesign', description: 'Refresh the marketing site, from navigation and design tokens to launch readiness.', color: 'violet' },
  { id: 'mobile', name: 'Mobile App', description: 'Build and validate the core mobile experience for iOS and Android.', color: 'mint' },
  { id: 'crm', name: 'CRM System', description: 'Improve the contact pipeline and make account management faster.', color: 'peach' },
];
const titles = [
  'Rebuild the primary navigation', 'Implement responsive product pages', 'Audit checkout accessibility',
  'Fix pricing table on small screens', 'Define typography and spacing tokens', 'Add preview links to release notes',
  'Write landing page smoke tests', 'Configure redirects for legacy URLs', 'Reduce image payload on the home page',
  'Implement onboarding walkthrough', 'Validate push notification permissions', 'Fix splash screen flicker on Android',
  'Add offline state to the inbox', 'Test sign-in with biometric fallback', 'Localize empty states',
  'Add deep links to notifications', 'Measure cold start performance', 'Update app store screenshots',
  'Build CSV import for contacts', 'Fix duplicate contacts after merge', 'Add activity log to deal details',
  'Test contact search with diacritics', 'Improve keyboard flow in the deal editor', 'Document pipeline status mappings',
  'Validate exports with Unicode data', 'Resolve stale owner in the contact list', 'Add empty state to segment results',
];
const day = 86_400_000;
export const taskKey = (id: number) => 'TF-' + id;
export const dateKey = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
export const formatDue = (due: string, type: TaskFields['type'], onBoard = false) => {
  if (!due) return '—';
  const date = new Date(due + 'T12:00:00');
  if (onBoard && type === 'Bug') date.setDate(date.getDate() - 1);
  return new Intl.DateTimeFormat('ru-RU', { month: 'short', day: 'numeric' }).format(date);
};
export const timestamp = (at: number) => new Intl.DateTimeFormat('ru-RU', {
  month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
}).format(at);
export const isOverdue = (task: Task) => Boolean(task.due && task.due < dateKey(new Date()) && task.status !== 'Done');
export function seed(): Database {
  const now = Date.now();
  const statusPattern: Status[] = ['To Do', 'In Progress', 'To Do', 'Done', 'Done', 'To Do', 'In Progress', 'Done', 'To Do'];
  const tasks = titles.map((title, index): Task => ({
    id: 101 + index,
    title: seedTitles[index],
    description: seedDescription,
    project: projects[Math.floor(index / 9)].id,
    status: statusPattern[index % 9],
    priority: priorities[(index * 2 + Math.floor(index / 9)) % 3],
    type: /^(Fix|Resolve)/.test(title) ? 'Bug' : index % 4 === 1 ? 'Feature' : 'Task',
    assignee: users[index % 3].id,
    due: dateKey(new Date(now + day * ((index % 12) - 3))),
    created: now - (titles.length - index) * 3_600_000,
    comments: index % 5 === 0 ? [{
      id: 'seed-' + index, author: 'qa', text: seedComment, at: now - day,
    }] : [],
  }));
  const activity: Activity[] = [
    { id: 'seed-3', actor: 'admin', action: 'created', subject: tasks[26].title, at: tasks[26].created, kind: 'task' },
    { id: 'seed-2', actor: 'qa', action: 'commented on', subject: tasks[25].title, at: tasks[25].created, kind: 'comment' },
    { id: 'seed-1', actor: 'admin', action: 'completed', subject: tasks[23].title, at: tasks[23].created, kind: 'move' },
    { id: 'seed-0', actor: 'qa', action: 'created', subject: tasks[22].title, at: tasks[22].created, kind: 'task' },
  ];
  return { tasks, projects: projects.map((project, index) => ({
    ...project, name: seedProjectNames[index], description: seedProjectDescriptions[index],
  })), activity, nextId: 128 };
}
export const storageKey = 'taskflow.v1.database';
export const sessionKey = 'taskflow.v1.session';
export function readDatabase(): Database {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const database = JSON.parse(raw) as Database;
      const translateSeedTitle = (title: string) => {
        const index = titles.indexOf(title);
        return index < 0 ? title : seedTitles[index];
      };
      return {
        ...database,
        tasks: database.tasks.map(task => ({
          ...task,
          title: translateSeedTitle(task.title),
          description: task.description === 'Review the current behavior, prepare the change, and verify it against the acceptance criteria before release.' ? seedDescription : task.description,
          comments: task.comments.map(comment => ({
            ...comment, text: comment.text === 'I’ll verify the edge cases in the next QA pass.' ? seedComment : comment.text,
          })),
        })),
        projects: database.projects.map(project => {
          const index = projects.findIndex(seedProject => seedProject.id === project.id);
          if (index < 0) return project;
          return {
            ...project,
            name: project.name === projects[index].name ? seedProjectNames[index] : project.name,
            description: project.description === projects[index].description ? seedProjectDescriptions[index] : project.description,
          };
        }),
        activity: database.activity.map(item => ({ ...item, subject: translateSeedTitle(item.subject) })),
      };
    }
  } catch {
    // Replace unreadable demo data with a fresh workspace.
  }
  return seed();
}
export const uniqueId = () => globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2);


"use client";

import { memo, type ReactNode, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Archive,
  Bell,
  CheckCircle2,
  Download,
  Edit3,
  Filter,
  Heart,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserMinus,
  UserPlus,
  Users,
  Workflow,
  X
} from "lucide-react";
import {
  getWorkspaceSnapshot,
  workspaceFallback,
  type CollaborationItem,
  type EnvironmentStage,
  type WorkspaceAuditEvent,
  type WorkspaceMember,
  type WorkspaceNotification,
  type WorkspaceNotificationKind,
  type WorkspaceProject,
  type WorkspaceRole,
  type WorkspaceSnapshot,
  type WorkspaceTeam
} from "../../services/workspace-api";

type WorkspaceView = "overview" | "projects" | "teams" | "settings" | "audit" | "organizations" | "activity" | "notifications" | "collaboration";
type ProjectForm = Pick<WorkspaceProject, "name" | "description" | "owner" | "ownerTeam" | "environment" | "status"> & { tags: string };

const roles: WorkspaceRole[] = ["Owner", "Admin", "Developer", "SRE", "Viewer", "Auditor"];
const environments: EnvironmentStage[] = ["development", "staging", "production"];
const projectStatuses: WorkspaceProject["status"][] = ["active", "at-risk", "archived"];
const notificationFilters: Array<"all" | WorkspaceNotificationKind> = ["all", "success", "warning", "error", "ai-recommendation", "system-event"];
const settingsTabs = ["Profile", "Appearance", "Notifications", "Security", "AI Preferences", "Keyboard Shortcuts"];

function emptyProjectForm(snapshot: WorkspaceSnapshot): ProjectForm {
  return {
    name: "",
    description: "",
    owner: snapshot.members[0]?.name ?? "Workspace Owner",
    ownerTeam: snapshot.teams[0]?.name ?? "Platform Engineering",
    environment: "development",
    status: "active",
    tags: ""
  };
}

function cx(...values: Array<string | false | undefined>) {
  return values.filter(Boolean).join(" ");
}

function matchesQuery(values: unknown[], query: string) {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;
  return values.some((value) => String(value ?? "").toLowerCase().includes(normalized));
}

function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "danger" | "info" }) {
  return (
    <span
      className={cx(
        "inline-flex items-center rounded-lg border px-2 py-1 text-xs font-medium",
        tone === "success" && "border-emerald-300/25 bg-emerald-300/10 text-emerald-200",
        tone === "warning" && "border-amber-300/25 bg-amber-300/10 text-amber-200",
        tone === "danger" && "border-rose-300/25 bg-rose-300/10 text-rose-200",
        tone === "info" && "border-cyan-300/25 bg-cyan-300/10 text-cyan-200",
        tone === "neutral" && "border-white/10 bg-white/5 text-slate-300"
      )}
    >
      {children}
    </span>
  );
}

function Panel({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-white/10 bg-neutral-950/80 p-4 shadow-sm shadow-black/20">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white">{title}</h2>
          {description ? <p className="mt-1 text-sm text-slate-400">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function IconButton({
  label,
  onClick,
  children,
  disabled = false
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="grid gap-2 text-sm text-slate-300">
      <span>{label}</span>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300"
      />
    </label>
  );
}

function SelectField<T extends string>({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: T;
  options: T[];
  onChange: (value: T) => void;
}) {
  return (
    <label className="grid gap-2 text-sm text-slate-300">
      <span>{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-white outline-none transition focus:border-cyan-300"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}

function SearchFilterBar({
  query,
  onQuery,
  filter,
  onFilter,
  filters,
  label
}: {
  query: string;
  onQuery: (value: string) => void;
  filter: string;
  onFilter: (value: string) => void;
  filters: string[];
  label: string;
}) {
  return (
    <div className="mb-4 grid gap-3 md:grid-cols-[1fr_220px]">
      <label className="relative">
        <span className="sr-only">{label}</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => onQuery(event.target.value)}
          placeholder={label}
          className="w-full rounded-lg border border-white/10 bg-black/30 py-2 pl-10 pr-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300"
        />
      </label>
      <label className="relative">
        <span className="sr-only">Filter</span>
        <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
        <select
          value={filter}
          onChange={(event) => onFilter(event.target.value)}
          className="w-full rounded-lg border border-white/10 bg-black/30 py-2 pl-10 pr-3 text-sm text-white outline-none transition focus:border-cyan-300"
        >
          {filters.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

const ProjectCard = memo(function ProjectCard({
  project,
  onEdit,
  onArchive,
  onFavorite
}: {
  project: WorkspaceProject;
  onEdit: (project: WorkspaceProject) => void;
  onArchive: (project: WorkspaceProject) => void;
  onFavorite: (project: WorkspaceProject) => void;
}) {
  const healthTone = project.health === "green" ? "success" : project.health === "yellow" ? "warning" : "danger";
  return (
    <article className="rounded-lg border border-white/10 bg-black/20 p-4" data-testid="project-card">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-white">{project.name}</h3>
            {project.favorite ? <Star className="h-4 w-4 fill-amber-300 text-amber-300" aria-label="Favorite project" /> : null}
          </div>
          <p className="mt-2 text-sm text-slate-400">{project.description}</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <IconButton label={`Favorite ${project.name}`} onClick={() => onFavorite(project)}>
            <Heart className={cx("h-4 w-4", project.favorite && "fill-rose-300 text-rose-300")} />
          </IconButton>
          <IconButton label={`Edit ${project.name}`} onClick={() => onEdit(project)}>
            <Edit3 className="h-4 w-4" />
          </IconButton>
          <IconButton label={`Archive ${project.name}`} onClick={() => onArchive(project)} disabled={project.status === "archived"}>
            <Archive className="h-4 w-4" />
          </IconButton>
        </div>
      </div>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-xs uppercase tracking-[0.16em] text-slate-500">Owner</dt>
          <dd className="mt-1 text-slate-200">{project.owner}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.16em] text-slate-500">Team</dt>
          <dd className="mt-1 text-slate-200">{project.ownerTeam}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.16em] text-slate-500">Environment</dt>
          <dd className="mt-1 capitalize text-slate-200">{project.environment}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-[0.16em] text-slate-500">Updated</dt>
          <dd className="mt-1 text-slate-200">{project.updatedAt}</dd>
        </div>
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        <Badge tone={project.status === "active" ? "success" : project.status === "at-risk" ? "warning" : "neutral"}>{project.status}</Badge>
        <Badge tone={healthTone}>{project.health}</Badge>
        {project.tags.map((tag) => (
          <Badge key={tag}>{tag}</Badge>
        ))}
      </div>
    </article>
  );
});

function ProjectDialog({
  snapshot,
  form,
  editing,
  onChange,
  onClose,
  onSubmit
}: {
  snapshot: WorkspaceSnapshot;
  form: ProjectForm;
  editing: WorkspaceProject | null;
  onChange: (form: ProjectForm) => void;
  onClose: () => void;
  onSubmit: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-dialog-title"
        className="w-full max-w-2xl rounded-lg border border-white/10 bg-neutral-950 p-5 shadow-2xl shadow-black/50"
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="project-dialog-title" className="text-lg font-semibold text-white">
              {editing ? "Edit project" : "Create project"}
            </h2>
            <p className="mt-1 text-sm text-slate-400">Project changes are stored in this workspace session.</p>
          </div>
          <IconButton label="Close project dialog" onClick={onClose}>
            <X className="h-4 w-4" />
          </IconButton>
        </div>
        <div className="grid gap-4">
          <TextField label="Name" value={form.name} onChange={(name) => onChange({ ...form, name })} />
          <TextField label="Description" value={form.description} onChange={(description) => onChange({ ...form, description })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField label="Owner" value={form.owner} options={snapshot.members.map((member) => member.name)} onChange={(owner) => onChange({ ...form, owner })} />
            <SelectField label="Team" value={form.ownerTeam} options={snapshot.teams.map((team) => team.name)} onChange={(ownerTeam) => onChange({ ...form, ownerTeam })} />
            <SelectField label="Environment" value={form.environment} options={environments} onChange={(environment) => onChange({ ...form, environment })} />
            <SelectField label="Status" value={form.status} options={projectStatuses} onChange={(status) => onChange({ ...form, status })} />
          </div>
          <TextField label="Tags" value={form.tags} onChange={(tags) => onChange({ ...form, tags })} placeholder="incident, workflow, ai" />
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button type="button" onClick={onClose} className="rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-300 hover:bg-white/10">
            Cancel
          </button>
          <button
            type="button"
            onClick={onSubmit}
            disabled={!form.name.trim() || !form.description.trim()}
            className="rounded-lg bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-cyan-200 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {editing ? "Save project" : "Create project"}
          </button>
        </div>
      </section>
    </div>
  );
}

function WorkspaceHome({
  snapshot,
  notifications,
  setNotifications
}: {
  snapshot: WorkspaceSnapshot;
  notifications: WorkspaceNotification[];
  setNotifications: (notifications: WorkspaceNotification[]) => void;
}) {
  const unread = notifications.filter((notification) => !notification.read).length;
  const activeConversations = snapshot.collaboration.filter((item) => item.kind === "conversation");
  const recentWorkflows = snapshot.collaboration.filter((item) => item.kind === "workflow");
  const assignedTasks = [
    { id: "task-1", title: "Review production promotion", owner: "Maya Patel", due: "Today" },
    { id: "task-2", title: "Attach audit evidence", owner: "Nora Lim", due: "Tomorrow" },
    { id: "task-3", title: "Resolve marketplace exception", owner: "Jon Bell", due: "This week" }
  ];

  return (
    <div className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Metric icon={<Star className="h-4 w-4" />} label="Recent projects" value={String(snapshot.projects.length)} />
        <Metric icon={<MessageSquare className="h-4 w-4" />} label="Active conversations" value={String(activeConversations.length)} />
        <Metric icon={<Workflow className="h-4 w-4" />} label="Shared workflows" value={String(recentWorkflows.length)} />
        <Metric icon={<Bell className="h-4 w-4" />} label="Unread notifications" value={String(unread)} />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Panel title="Recent Projects" description="Current collaborative workspaces with owners, status, and runtime context.">
          <div className="grid gap-3">
            {snapshot.projects.slice(0, 4).map((project) => (
              <div key={project.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-black/20 p-3">
                <div>
                  <p className="font-medium text-white">{project.name}</p>
                  <p className="text-sm text-slate-400">{project.ownerTeam} • {project.lastActivity}</p>
                </div>
                <Badge tone={project.status === "at-risk" ? "warning" : "success"}>{project.status}</Badge>
              </div>
            ))}
          </div>
        </Panel>
        <Panel title="Runtime Status" description="Environment health summarized for workspace owners.">
          <div className="grid gap-3">
            {snapshot.environments.map((environment) => (
              <div key={environment.id} className="rounded-lg border border-white/10 bg-black/20 p-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-white">{environment.name}</p>
                  <Badge tone={environment.status === "healthy" ? "success" : environment.status === "degraded" ? "warning" : "danger"}>{environment.status}</Badge>
                </div>
                <p className="mt-1 text-sm text-slate-400">{environment.region} • {environment.version}</p>
              </div>
            ))}
          </div>
        </Panel>
      </div>
      <div className="grid gap-4 xl:grid-cols-3">
        <CompactList title="Active Conversations" items={activeConversations.map((item) => `${item.title} • ${item.updatedAt}`)} />
        <CompactList title="Recent Workflows" items={recentWorkflows.map((item) => `${item.title} • ${item.status}`)} />
        <CompactList title="Assigned Tasks" items={assignedTasks.map((task) => `${task.title} • ${task.owner} • ${task.due}`)} />
      </div>
      <ActivityTimeline items={snapshot.activityFeed} />
      <div className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
        <NotificationsView notifications={notifications} setNotifications={setNotifications} />
        <CollaborationView items={snapshot.collaboration} />
      </div>
    </div>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/10 bg-neutral-950/80 p-4">
      <div className="flex items-center gap-2 text-cyan-200">{icon}<span className="text-xs uppercase tracking-[0.16em]">{label}</span></div>
      <p className="mt-3 text-2xl font-semibold text-white">{value}</p>
    </div>
  );
}

function CompactList({ title, items }: { title: string; items: string[] }) {
  return (
    <Panel title={title}>
      <ul className="grid gap-2">
        {items.map((item) => (
          <li key={item} className="rounded-lg border border-white/10 bg-black/20 p-3 text-sm text-slate-300">{item}</li>
        ))}
      </ul>
    </Panel>
  );
}

function ProjectsView({
  snapshot,
  projects,
  setProjects
}: {
  snapshot: WorkspaceSnapshot;
  projects: WorkspaceProject[];
  setProjects: (projects: WorkspaceProject[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editing, setEditing] = useState<WorkspaceProject | null>(null);
  const [form, setForm] = useState<ProjectForm>(() => emptyProjectForm(snapshot));
  const [dialogOpen, setDialogOpen] = useState(false);

  const filtered = useMemo(
    () =>
      projects
        .filter((project) => filter === "all" || project.status === filter || project.environment === filter)
        .filter((project) => matchesQuery([project.name, project.description, project.owner, project.ownerTeam, project.environment, project.status, ...project.tags], query)),
    [filter, projects, query]
  );

  function openCreate() {
    setEditing(null);
    setForm(emptyProjectForm(snapshot));
    setDialogOpen(true);
  }

  function openEdit(project: WorkspaceProject) {
    setEditing(project);
    setForm({ ...project, tags: project.tags.join(", ") });
    setDialogOpen(true);
  }

  function submitProject() {
    const tags = form.tags.split(",").map((tag) => tag.trim()).filter(Boolean);
    if (editing) {
      setProjects(projects.map((project) => (project.id === editing.id ? { ...project, ...form, tags, updatedAt: new Date().toISOString().slice(0, 10) } : project)));
    } else {
      setProjects([
        {
          id: `proj-${Date.now()}`,
          ...form,
          tags,
          health: "green",
          services: ["orchestration-bff-service"],
          workflows: 0,
          createdAt: new Date().toISOString().slice(0, 10),
          updatedAt: new Date().toISOString().slice(0, 10),
          lastActivity: "just now",
          favorite: false
        },
        ...projects
      ]);
    }
    setDialogOpen(false);
  }

  return (
    <Panel
      title="Projects"
      description="Organize collaborative AI work by team, environment, status, and ownership."
      action={
        <button type="button" onClick={openCreate} className="inline-flex items-center gap-2 rounded-lg bg-cyan-300 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-200">
          <Plus className="h-4 w-4" />
          Create
        </button>
      }
    >
      <SearchFilterBar query={query} onQuery={setQuery} filter={filter} onFilter={setFilter} filters={["all", ...projectStatuses, ...environments]} label="Search projects" />
      <div className="grid gap-3">
        {filtered.map((project) => (
          <ProjectCard
            key={project.id}
            project={project}
            onEdit={openEdit}
            onArchive={(target) => setProjects(projects.map((project) => (project.id === target.id ? { ...project, status: "archived", updatedAt: new Date().toISOString().slice(0, 10) } : project)))}
            onFavorite={(target) => setProjects(projects.map((project) => (project.id === target.id ? { ...project, favorite: !project.favorite } : project)))}
          />
        ))}
      </div>
      {dialogOpen ? <ProjectDialog snapshot={snapshot} form={form} editing={editing} onChange={setForm} onClose={() => setDialogOpen(false)} onSubmit={submitProject} /> : null}
    </Panel>
  );
}

function TeamsView({
  teams,
  members,
  setMembers
}: {
  teams: WorkspaceTeam[];
  members: WorkspaceMember[];
  setMembers: (members: WorkspaceMember[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [inviteEmail, setInviteEmail] = useState("");

  const filteredMembers = useMemo(
    () =>
      members
        .filter((member) => roleFilter === "all" || member.role === roleFilter)
        .filter((member) => matchesQuery([member.name, member.email, member.role, member.team, member.recentActivity], query)),
    [members, query, roleFilter]
  );

  function inviteMember() {
    const email = inviteEmail.trim().toLowerCase();
    if (!email) return;
    setMembers([
      {
        id: `mem-${Date.now()}`,
        name: email.split("@")[0]?.replace(/[._-]/g, " ") || "Invited member",
        email,
        role: "Viewer",
        team: teams[0]?.name ?? "Platform Engineering",
        status: "invited",
        permissions: ["workspace:read"],
        activeSessions: 0,
        recentActivity: "Invitation sent"
      },
      ...members
    ]);
    setInviteEmail("");
  }

  return (
    <div className="grid gap-4">
      <Panel title="Team Management" description="Invite members, manage roles and permissions, and monitor live sessions.">
        <div className="mb-4 grid gap-3 md:grid-cols-[1fr_auto]">
          <TextField label="Invite member by email" value={inviteEmail} onChange={setInviteEmail} placeholder="name@company.com" />
          <button type="button" onClick={inviteMember} className="self-end rounded-lg bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-200">
            <span className="inline-flex items-center gap-2"><UserPlus className="h-4 w-4" /> Invite</span>
          </button>
        </div>
        <SearchFilterBar query={query} onQuery={setQuery} filter={roleFilter} onFilter={setRoleFilter} filters={["all", ...roles]} label="Search members" />
        <div className="overflow-x-auto rounded-lg border border-white/10">
          <table className="min-w-[760px] w-full text-left text-sm">
            <caption className="sr-only">Workspace members with roles, permissions, sessions, and activity</caption>
            <thead className="bg-white/5 text-xs uppercase tracking-[0.16em] text-slate-400">
              <tr>
                <th scope="col" className="px-3 py-3">Member</th>
                <th scope="col" className="px-3 py-3">Team</th>
                <th scope="col" className="px-3 py-3">Role</th>
                <th scope="col" className="px-3 py-3">Sessions</th>
                <th scope="col" className="px-3 py-3">Activity</th>
                <th scope="col" className="px-3 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filteredMembers.map((member) => (
                <tr key={member.id} className="bg-black/20">
                  <td className="px-3 py-3 text-white">{member.name}<p className="text-xs text-slate-500">{member.email}</p></td>
                  <td className="px-3 py-3 text-slate-300">{member.team}</td>
                  <td className="px-3 py-3">
                    <select
                      aria-label={`Change role for ${member.name}`}
                      value={member.role}
                      onChange={(event) => setMembers(members.map((item) => (item.id === member.id ? { ...item, role: event.target.value as WorkspaceRole, recentActivity: "Role changed" } : item)))}
                      className="rounded-lg border border-white/10 bg-neutral-950 px-2 py-1 text-slate-200"
                    >
                      {roles.map((role) => <option key={role} value={role}>{role}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-3 text-slate-300">{member.activeSessions ?? 0}</td>
                  <td className="px-3 py-3 text-slate-300">{member.recentActivity}</td>
                  <td className="px-3 py-3">
                    <IconButton label={`Remove ${member.name}`} onClick={() => setMembers(members.filter((item) => item.id !== member.id))}>
                      <UserMinus className="h-4 w-4" />
                    </IconButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <div className="grid gap-4 xl:grid-cols-2">
        {teams.map((team) => (
          <Panel key={team.id} title={team.name} description={team.description}>
            <div className="grid gap-3 text-sm">
              <div className="flex flex-wrap gap-2">
                <Badge tone="info">{team.members} members</Badge>
                <Badge>{team.activeSessions ?? 0} sessions active</Badge>
                {team.permissions?.map((permission) => <Badge key={permission}>{permission}</Badge>)}
              </div>
              <CompactList title="Recent Activity" items={team.recentActivity ?? []} />
            </div>
          </Panel>
        ))}
      </div>
      <p className="sr-only">active sessions</p>
    </div>
  );
}

function CollaborationView({ items }: { items: CollaborationItem[] }) {
  const [comment, setComment] = useState("");
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");
  const active = items.find((item) => item.id === activeId) ?? items[0];

  return (
    <div className="grid gap-4 xl:grid-cols-[360px_1fr]">
      <Panel title="Shared Work" description="Conversations and workflows available to project collaborators.">
        <div className="grid gap-3">
          {items.map((item) => (
            <button key={item.id} type="button" onClick={() => setActiveId(item.id)} className={cx("rounded-lg border p-3 text-left transition", active?.id === item.id ? "border-cyan-300/40 bg-cyan-300/10" : "border-white/10 bg-black/20 hover:bg-white/5")}>
              <p className="font-medium text-white">{item.title}</p>
              <p className="mt-1 text-sm text-slate-400">{item.kind} • {item.updatedAt}</p>
            </button>
          ))}
        </div>
      </Panel>
      {active ? (
        <Panel title={active.title} description={`${active.owner} owns this ${active.kind}.`}>
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge tone="info">{active.status}</Badge>
            {active.participants.map((participant) => <Badge key={participant}>{participant}</Badge>)}
          </div>
          <div className="grid gap-3" aria-label="Comments">
            {active.comments.map((entry) => (
              <article key={entry.id} className="rounded-lg border border-white/10 bg-black/20 p-3">
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <p className="font-medium text-white">{entry.author}</p>
                  <time className="text-slate-500">{entry.timestamp}</time>
                </div>
                <p className="mt-2 text-sm text-slate-300">{entry.message}</p>
                {entry.mention ? <Badge tone="info">{entry.mention}</Badge> : null}
              </article>
            ))}
          </div>
          <label className="mt-4 grid gap-2 text-sm text-slate-300">
            <span>Add comment with @mention</span>
            <textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={3} className="rounded-lg border border-white/10 bg-black/30 p-3 text-white outline-none focus:border-cyan-300" placeholder="@Maya please review the shared workflow evidence." />
          </label>
          <button type="button" onClick={() => setComment("")} className="mt-3 rounded-lg bg-cyan-300 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-200">Post comment</button>
        </Panel>
      ) : null}
    </div>
  );
}

function NotificationsView({
  notifications,
  setNotifications
}: {
  notifications: WorkspaceNotification[];
  setNotifications: (notifications: WorkspaceNotification[]) => void;
}) {
  const [filter, setFilter] = useState<(typeof notificationFilters)[number]>("all");
  const [query, setQuery] = useState("");
  const filtered = notifications
    .filter((notification) => filter === "all" || notification.kind === filter)
    .filter((notification) => matchesQuery([notification.title, notification.message, notification.timestamp, notification.kind], query));
  const iconMap: Record<WorkspaceNotificationKind, ReactNode> = {
    success: <CheckCircle2 className="h-4 w-4 text-emerald-300" />,
    warning: <ShieldCheck className="h-4 w-4 text-amber-300" />,
    error: <X className="h-4 w-4 text-rose-300" />,
    "ai-recommendation": <Sparkles className="h-4 w-4 text-cyan-300" />,
    "system-event": <Activity className="h-4 w-4 text-slate-300" />
  };

  return (
    <Panel
      title="Notification Center"
      description="Filter enterprise alerts, AI recommendations, and system events."
      action={<button type="button" onClick={() => setNotifications(notifications.map((item) => ({ ...item, read: true })))} className="rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/10">Mark workspace notifications read</button>}
    >
      <SearchFilterBar query={query} onQuery={setQuery} filter={filter} onFilter={(value) => setFilter(value as (typeof notificationFilters)[number])} filters={notificationFilters} label="Search notifications" />
      <div className="grid gap-3">
        {filtered.map((notification) => (
          <article key={notification.id} className={cx("rounded-lg border p-3", notification.read ? "border-white/10 bg-black/20" : "border-cyan-300/30 bg-cyan-300/10")}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex gap-3">
                <span className="mt-1">{iconMap[notification.kind]}</span>
                <div>
                  <h3 className="font-medium text-white">{notification.title}</h3>
                  <p className="mt-1 text-sm text-slate-300">{notification.message}</p>
                  <time className="mt-2 block text-xs text-slate-500">{notification.timestamp}</time>
                </div>
              </div>
              <button type="button" onClick={() => setNotifications(notifications.map((item) => (item.id === notification.id ? { ...item, read: !item.read } : item)))} className="rounded-lg border border-white/10 px-2 py-1 text-xs text-slate-300 hover:bg-white/10">
                {notification.read ? "Unread" : "Read"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </Panel>
  );
}

function AuditLogView({ events }: { events: WorkspaceAuditEvent[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [limit, setLimit] = useState(20);
  const filtered = events
    .filter((event) => filter === "all" || event.result === filter || event.environment === filter)
    .filter((event) => matchesQuery([event.timestamp, event.actor, event.action, event.resource, event.result, event.environment], query));
  const visible = filtered.slice(0, limit);

  return (
    <Panel title="Audit Log" description="Accessible, searchable compliance history for workspace actions." action={<button type="button" className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/10"><Download className="h-4 w-4" /> Export</button>}>
      <SearchFilterBar query={query} onQuery={setQuery} filter={filter} onFilter={setFilter} filters={["all", "success", "warning", "error", ...environments]} label="Search audit log" />
      <div className="overflow-x-auto rounded-lg border border-white/10">
        <table className="min-w-[860px] w-full text-left text-sm">
          <caption className="sr-only">Audit events by timestamp, user, action, resource, result, and environment</caption>
          <thead className="bg-white/5 text-xs uppercase tracking-[0.16em] text-slate-400">
            <tr>
              {["Timestamp", "User", "Action", "Resource", "Result", "Environment"].map((head) => <th key={head} scope="col" className="px-3 py-3">{head}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {visible.map((event) => (
              <tr key={event.id} className="bg-black/20">
                <td className="px-3 py-3 text-slate-300">{event.timestamp}</td>
                <td className="px-3 py-3 text-white">{event.actor}</td>
                <td className="px-3 py-3 text-slate-300">{event.action}</td>
                <td className="px-3 py-3 text-slate-300">{event.resource}</td>
                <td className="px-3 py-3"><Badge tone={event.result === "success" ? "success" : event.result === "warning" ? "warning" : "danger"}>{event.result}</Badge></td>
                <td className="px-3 py-3 capitalize text-slate-300">{event.environment}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {filtered.length > visible.length ? (
        <button type="button" onClick={() => setLimit(limit + 20)} className="mt-4 rounded-lg border border-white/10 px-3 py-2 text-sm text-slate-300 hover:bg-white/10">Show more</button>
      ) : null}
    </Panel>
  );
}

function SettingsView({ snapshot }: { snapshot: WorkspaceSnapshot }) {
  const [active, setActive] = useState(settingsTabs[0]);
  return (
    <Panel title="User Settings" description="Modern preferences for profile, workspace experience, security, AI behavior, and shortcuts.">
      <div className="grid gap-4 xl:grid-cols-[260px_1fr]">
        <nav aria-label="Settings sections" className="grid content-start gap-2">
          {settingsTabs.map((tab) => (
            <button key={tab} type="button" onClick={() => setActive(tab)} className={cx("rounded-lg border px-3 py-2 text-left text-sm", active === tab ? "border-cyan-300/40 bg-cyan-300/10 text-cyan-100" : "border-white/10 text-slate-300 hover:bg-white/5")}>{tab}</button>
          ))}
        </nav>
        <div className="rounded-lg border border-white/10 bg-black/20 p-4">
          <h3 className="text-lg font-semibold text-white">{active}</h3>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <TextField label="Display name" value="Platform Admin" onChange={() => undefined} />
            <TextField label="Organization" value={snapshot.organization.name} onChange={() => undefined} />
            <label className="flex items-center gap-3 rounded-lg border border-white/10 p-3 text-sm text-slate-300">
              <input type="checkbox" defaultChecked className="h-4 w-4 rounded border-white/20 bg-black" />
              Enable workspace notifications
            </label>
            <label className="flex items-center gap-3 rounded-lg border border-white/10 p-3 text-sm text-slate-300">
              <input type="checkbox" defaultChecked={snapshot.settings.requireSso} className="h-4 w-4 rounded border-white/20 bg-black" />
              Require security confirmation for sensitive actions
            </label>
          </div>
          <div className="mt-4 grid gap-2 text-sm text-slate-300">
            <p><span className="text-slate-500">AI tone:</span> concise operational recommendations</p>
            <p><span className="text-slate-500">Keyboard:</span> slash commands, command center, and table search shortcuts enabled</p>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function ActivityTimeline({ items }: { items: WorkspaceSnapshot["activityFeed"] }) {
  return (
    <Panel title="Activity Feed" description="Timeline of conversations, workflow executions, deployments, runtime events, and user actions.">
      <ol className="relative grid gap-3" aria-label="Workspace activity timeline">
        {items.map((item) => (
          <li key={item.id} className="grid gap-2 rounded-lg border border-white/10 bg-black/20 p-3 sm:grid-cols-[80px_1fr]">
            <time className="text-sm font-medium text-cyan-200">{item.timestamp}</time>
            <div>
              <p className="font-medium text-white">{item.title}</p>
              <p className="text-sm text-slate-400">{item.detail}</p>
              <p className="mt-1 text-xs text-slate-500">{item.actor}</p>
            </div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export function WorkspaceManagementPlatform({ view }: { view: WorkspaceView }) {
  const [snapshot, setSnapshot] = useState<WorkspaceSnapshot>(workspaceFallback);
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<WorkspaceProject[]>(workspaceFallback.projects);
  const [members, setMembers] = useState<WorkspaceMember[]>(workspaceFallback.members);
  const [notifications, setNotifications] = useState<WorkspaceNotification[]>(workspaceFallback.notifications);

  useEffect(() => {
    let mounted = true;
    getWorkspaceSnapshot().then((next) => {
      if (!mounted) return;
      setSnapshot(next);
      setProjects(next.projects);
      setMembers(next.members);
      setNotifications(next.notifications);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const effectiveSnapshot = useMemo(() => ({ ...snapshot, projects, members, notifications }), [members, notifications, projects, snapshot]);

  return (
    <main className="grid min-w-0 gap-5 overflow-x-hidden" data-testid="workspace-management-platform">
      <header className="rounded-lg border border-white/10 bg-neutral-950/80 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">Collaborative AI workspace</p>
            <h1 className="mt-2 text-2xl font-semibold text-white">Workspace Home</h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-400">
              Organize projects, teams, shared work, notifications, activity, settings, and audit evidence in one enterprise workspace.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="info">{effectiveSnapshot.organization.region}</Badge>
            <Badge>{effectiveSnapshot.organization.plan}</Badge>
            {loading ? <Badge tone="warning">Syncing</Badge> : <Badge tone="success">Ready</Badge>}
          </div>
        </div>
      </header>

      {view === "overview" ? (
        <WorkspaceHome snapshot={effectiveSnapshot} notifications={notifications} setNotifications={setNotifications} />
      ) : view === "projects" ? (
        <ProjectsView snapshot={effectiveSnapshot} projects={projects} setProjects={setProjects} />
      ) : view === "teams" ? (
        <TeamsView teams={effectiveSnapshot.teams} members={members} setMembers={setMembers} />
      ) : view === "settings" ? (
        <SettingsView snapshot={effectiveSnapshot} />
      ) : view === "audit" ? (
        <AuditLogView events={effectiveSnapshot.auditEvents} />
      ) : view === "activity" ? (
        <ActivityTimeline items={effectiveSnapshot.activityFeed} />
      ) : view === "notifications" ? (
        <NotificationsView notifications={notifications} setNotifications={setNotifications} />
      ) : view === "collaboration" ? (
        <CollaborationView items={effectiveSnapshot.collaboration} />
      ) : (
        <div className="grid gap-4">
          <Panel title="Organization" description="Tenant, compliance, and workspace notification overview.">
            <div className="grid gap-3 md:grid-cols-2">
              <Metric icon={<Users className="h-4 w-4" />} label="Members" value={String(members.length)} />
              <Metric icon={<ShieldCheck className="h-4 w-4" />} label="Compliance controls" value={String(effectiveSnapshot.organization.compliance.length)} />
            </div>
          </Panel>
          <NotificationsView notifications={notifications} setNotifications={setNotifications} />
          <CollaborationView items={effectiveSnapshot.collaboration} />
        </div>
      )}
    </main>
  );
}

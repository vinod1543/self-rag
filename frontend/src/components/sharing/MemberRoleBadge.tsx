type MemberRoleBadgeProps = {
  role: "owner" | "editor" | "viewer";
};

export function MemberRoleBadge({ role }: MemberRoleBadgeProps) {
  return <span className={`member-role-badge is-${role}`}>{role}</span>;
}

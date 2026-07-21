export function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

export function starsText(rating) {
  const rounded = Math.round(rating || 0);
  return "★".repeat(rounded) + "☆".repeat(5 - rounded);
}

export function roleLabel(role) {
  return (
    { admin: "Administrateur", etudiant: "Étudiant·e", enseignant: "Enseignant·e", lecteur: "Lecteur·rice" }[role] ||
    role
  );
}

// Liest und schreibt die Pinnwand direkt auf GitHub. Ein Speichern ist genau ein Commit, nie mit Gewalt.
export const REPO = 'ultimatedr460n/ultimatedr460n.github.io';
export const AUTOR = { name: 'ULTIMATEDR460N', email: 'ultimatedr460n@users.noreply.github.com' };

export class GithubFehler extends Error {
  constructor(code, text) { super(text); this.code = code; }
}

export function github(schluessel, fetchFn = (...a) => fetch(...a)) {
  async function ruf(pfad, { methode = 'GET', daten, roh = false } = {}) {
    let r;
    try {
      r = await fetchFn(`https://api.github.com/repos/${REPO}${pfad}`, {
        method: methode, cache: 'no-store',
        headers: {
          Authorization: `Bearer ${schluessel}`,
          Accept: roh ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        ...(daten ? { body: JSON.stringify(daten) } : {}),
      });
    } catch {
      throw new GithubFehler('netz', 'GitHub ist nicht erreichbar. Bitte Internet prüfen.');
    }
    if (r.status === 401) throw new GithubFehler('schluessel', 'Der Zugangsschlüssel ist ungültig oder abgelaufen.');
    if (r.status === 403) throw new GithubFehler('schluessel', 'GitHub lehnt ab: Der Schlüssel braucht für dieses Repository „Contents: Read and write“ (oder zu viele Anfragen).');
    if (r.status === 404) throw new GithubFehler('fehlt', 'Auf GitHub nicht gefunden. Ist die Verwaltung schon am PC eingerichtet und der Schlüssel für das richtige Repository?');
    if (r.status === 422 && methode === 'PATCH') throw new GithubFehler('veraltet', 'Auf GitHub hat sich inzwischen etwas geändert.');
    if (!r.ok) throw new GithubFehler('netz', `GitHub antwortet mit ${r.status}.`);
    return roh ? r.text() : r.json();
  }

  return {
    async lade() {
      const kopf = (await ruf('/git/ref/heads/main')).object.sha;
      const lies = async (datei) => JSON.parse(await ruf(`/contents/${datei}?ref=${kopf}`, { roh: true }));
      return { kopf, karten: await lies('karten.json'), stand: await lies('stand.json') };
    },
    async veroeffentliche(kopf, dateien, nachricht = 'Pinnwand aktualisiert') {
      const basis = (await ruf(`/git/commits/${kopf}`)).tree.sha;
      const baum = await ruf('/git/trees', { methode: 'POST', daten: {
        base_tree: basis,
        tree: Object.entries(dateien).map(([path, content]) => ({ path, mode: '100644', type: 'blob', content })),
      } });
      const commit = await ruf('/git/commits', { methode: 'POST', daten: {
        message: nachricht, tree: baum.sha, parents: [kopf], author: AUTOR, committer: AUTOR,
      } });
      await ruf('/git/refs/heads/main', { methode: 'PATCH', daten: { sha: commit.sha, force: false } });
      return commit.sha;
    },
  };
}

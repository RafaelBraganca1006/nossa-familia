const FAMILIAS = {"pai":{"de":"carlos","nome":"Família de Carlos","sobrenomes":"Oliveira · Brandão · Sartori · Leonardi","avos":["rui","mantonieta"],"ramos":[["raquel",-480,["bruno","beatriz"]],["carlos",-160,["rafael","paula"]],["paulo",160,["francisco"]],["analuisa",480,[]]]}};
/* quem pertence a uma família: os filhos (Rafael e Paula), o pai ou a mãe e todos os antepassados */
function parentesDe(f) { return (FAMILIAS[f].ramos || []).flatMap(([id, , filhos_]) => [id, ...filhos_]); }
function daFamilia(f) {
  const set = new Set(), subir = id => { if (id && P[id] && !set.has(id)) { set.add(id); subir(P[id].p); subir(P[id].m); } };
  subir(FAMILIAS[f].de);
  return set;
}
const FAMILIA = new URLSearchParams(location.search).get('f');
if (document.body.dataset.entrada === undefined) {
  if (!FAMILIAS[FAMILIA]) location.replace('index.html');
  else {
    const dentro = daFamilia(FAMILIA), fica = new Set([...dentro, ...parentesDe(FAMILIA), 'rafael', 'paula']);
    const manter = (lista, teste) => lista.splice(0, lista.length, ...lista.filter(teste));
    manter(D, d => d.q.some(i => fica.has(i)));
    manter(H, h => h.q.some(i => fica.has(i)));
    manter(ANALISE, a => a.lado === FAMILIA || a.lado === 'ambos');
    for (const id of Object.keys(P)) if (!fica.has(id)) delete P[id];
    for (const id of ['rafael', 'paula']) delete P[id][FAMILIA === 'pai' ? 'm' : 'p'];
    document.title = 'Nossa Família';
  }
}

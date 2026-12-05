// Funciones de presentación: sin DOM ni red, para poder probarlas con node --test.

export function porcentajes(opciones) {
  const total = opciones.reduce((suma, o) => suma + o.votos, 0);
  return opciones.map((o) => ({ ...o, porcentaje: total ? Math.round((o.votos / total) * 100) : 0 }));
}

export function textoTotal(n) {
  return n === 1 ? "1 voto" : `${n} votos`;
}

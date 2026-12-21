// Fuente única de contenido. Fechas ISO (AAAA-MM-DD), o '' si no se conocen.
// Los resúmenes usan tipo 'resumen' para compartir esta fuente con el listado mensual.
// relacionado contiene el id de otra entrada. Los enlaces de fichas existentes se conservan.
// imagen es opcional. Si falta o está vacía, no se crea ningún elemento de imagen.
export const CONTENIDOS = [
  {
    id: 'resumen-diciembre-2026', tipo: 'resumen',
    titulo: 'Diciembre 2026 · En un minuto', fecha: '2026-12-21',
    estado: '', categoria: '',
    resumen: 'Coeficiente reductor de jubilación, calendarios laborales de 2027, formación, ventajas para afiliados y plan de pensiones.',
    temasBreves: 'Coeficiente reductor de jubilación, calendarios 2027 y plan de pensiones',
    enlace: 'diciembre-en-un-minuto.html', relacionado: ''
  },
  {
    id: 'resumen-noviembre-2026', tipo: 'resumen',
    titulo: 'Noviembre 2026 · En un minuto', fecha: '2026-11-30',
    estado: '', categoria: '',
    resumen: 'Resumen visual de noviembre: tiempos de descanso, DJ fraccionadas, calendarios laborales de 2027, comedor y coeficiente reductor de jubilación.',
    temasBreves: 'Tiempos de descanso, DJ fraccionadas y calendarios 2027',
    enlace: 'noviembre-en-un-minuto.html', relacionado: ''
  },
  {
    id: 'resumen-octubre-2026', tipo: 'resumen',
    titulo: 'Octubre 2026 · En un minuto', fecha: '2026-10-31',
    estado: '', categoria: '',
    resumen: 'Resumen visual de octubre: comedor, pluses de Navidad, movilidad sostenible, emergencias climáticas y nuevas encuestas en la app.',
    temasBreves: 'Comedor, pluses de Navidad y movilidad sostenible',
    enlace: 'octubre-en-un-minuto.html', relacionado: ''
  },
  {
    id: 'resumen-septiembre-2026', tipo: 'resumen',
    titulo: 'Septiembre 2026 · En un minuto', fecha: '2026-09-30',
    estado: '', categoria: '',
    resumen: 'Resumen de septiembre: datos de afiliación sindical, encuestas tras una baja médica, coeficientes reductores de jubilación, movilidad sostenible y presentación de la app STR.',
    temasBreves: 'Datos de afiliación, encuestas tras una baja y jubilación',
    enlace: 'septiembre-en-un-minuto.html', relacionado: ''
  },
  {
    id: 'resumen-julio-2026', tipo: 'resumen',
    titulo: 'Julio 2026 · En un minuto', fecha: '2026-07-31',
    estado: '', categoria: '',
    resumen: 'Lo más destacado de la actividad sindical de julio.',
    temasBreves: 'Pausas en Mantenimiento, jubilación anticipada y comedor',
    enlace: 'julio-en-un-minuto.html', relacionado: ''
  },
  {
    id: 'resumen-junio-2026', tipo: 'resumen',
    titulo: 'Junio 2026 · En un minuto', fecha: '2026-06-30',
    estado: '', categoria: '',
    resumen: 'Lo más destacado de la actividad sindical de junio.',
    temasBreves: 'Calendarios laborales, cálculo de la V y jubilación',
    enlace: 'junio-en-un-minuto.html', relacionado: ''
  },
  {
    id: 'sharepoint', tipo: 'tema',
    titulo: 'Filtración de datos en SharePoint',
    fecha: '2026-10', estado: 'abierto', categoria: '',
    resumen: '',
    enlace: 'cronologia-sharepoint.html', relacionado: '',
    ficha: {
      actuaciones: 'STR pidió explicaciones a la empresa.',
      proximoPaso: 'La empresa todavía no ha aclarado el alcance de la filtración ni por qué no avisó a la plantilla.'
    },
    aviso: { categoria: 'documentation-info', id: 'documentation-explanation-2026-09-30' }
  },
  {
    id: 'precio-recarga', tipo: 'proyecto',
    titulo: 'Precio del kWh de los cargadores eléctricos',
    fecha: '', estado: 'en curso', categoria: 'Movilidad sostenible',
    resumen: 'Proponemos reducir el precio por kWh de los puntos de recarga.',
    enlace: 'actividad-informacion-sindical.html?ficha=precio-recarga',
    relacionado: 'puntos-recarga', precioActualKwh: '',
    publicacion: {
      parrafos: [
        'Recargar el coche en el aparcamiento de la planta cuesta hoy **0,26 €/kWh más IVA**. Desde STR consideramos que es un precio elevado para un servicio pensado para la plantilla.',
        'Proponemos que la empresa aplique, como mejora social permanente, un precio más ajustado al coste real de la energía y tres tarifas según la hora (valle, llano y punta). Así, recargar en las franjas más baratas, como la nocturna, saldría más económico.',
        'Esta medida es especialmente importante para quienes entran a las seis de la mañana o salen de noche y tienen pocas alternativas de transporte público.',
        'Os iremos informando.',
      ],
    },
    ficha: {
      objetivo: 'Proponemos que la empresa reduzca el precio por kWh de los puntos de recarga, que consideramos muy alto.',
      actuaciones: '', proximoPaso: '', cuando: ''
    }
  },
  {
    id: 'reunion-comedor-2026-09', tipo: 'reunión',
    titulo: 'Resumen reunión comedor', fecha: '2026-09-07', estado: '', categoria: '',
    resumen: 'Reunión con la empresa y Sodexo sobre la propuesta de mejora del servicio y la encuesta a la plantilla.',
    enlace: 'comunicado-comedor.html', relacionado: ''
  },
  {
    id: 'prima-covid', tipo: 'logro', titulo: 'Prima COVID', fecha: '',
    estado: 'conseguido', categoria: 'Condiciones laborales y reconocimiento económico',
    resumen: '', enlace: 'actividad-informacion-sindical.html?ficha=prima-covid', relacionado: '',
    ficha: {
      objetivo: 'La empresa aprobó el pago de una prima a las personas que siguieron trabajando durante la pandemia.',
      actuaciones: 'Durante la pandemia propusimos a la empresa que se reconociera con una prima a quienes acudían a trabajar. Defendimos que ese esfuerzo debía compensarse. No hubo unanimidad entre las secciones sindicales, ya que otras planteaban que la prima debía cobrarla toda la plantilla. La empresa aceptó nuestra propuesta y se abonó la prima.',
      cuando: ''
    }
  },
  {
    id: 'pluses-especiales', tipo: 'logro', titulo: 'Pluses de días especiales de Navidad', fecha: '2025-07',
    estado: 'conseguido', categoria: 'Condiciones laborales y reconocimiento económico',
    resumen: 'Las plantillas de los departamentos de servicio a producción quedan incluidas en los días especiales de Navidad.',
    enlace: 'actividad-informacion-sindical.html?ficha=pluses-especiales', relacionado: 'resumen-octubre-2026',
    textoRelacionado: 'En la última reunión trimestral con la Dirección de la empresa, STR preguntó si este año se abonarían los pluses de días especiales de Navidad acordados en el Acuerdo transversal de 8 de julio de 2025. La Dirección confirmó que sí se pagarán conforme a lo pactado.',
    ficha: {
      objetivo: 'El Acuerdo transversal de 8 de julio de 2025 incorporó la fórmula de días especiales de Navidad que proponía STR. Con ella, los departamentos que dan servicio a producción (Mantenimiento, Calibraciones, Aguas, SAF, CAP y CI) quedan incluidos en el reconocimiento de esos días.',
      actuaciones: 'El pacto de 19 de septiembre de 2016 sobre modificación del esquema de vacaciones dejó fuera a esos departamentos. Desde entonces, STR llevó esta reivindicación a todas las reuniones con la empresa y al comité, año tras año, hasta que la empresa aceptó nuestra fórmula.',
      cuando: 'Julio de 2025'
    }
  },
  {
    id: 'puntos-recarga', tipo: 'logro', titulo: 'Puntos de recarga para coches eléctricos', fecha: '',
    estado: 'conseguido', categoria: 'Movilidad sostenible',
    resumen: 'La empresa instaló puntos de recarga tras la insistencia de STR, que le demostró que la ley la obligaba.',
    enlace: 'nuestros-logros.html', relacionado: 'precio-recarga',
    imagen: '',
    enlaceNorma: 'https://www.boe.es/buscar/act.php?id=BOE-A-2021-21096#a4',
    siguientePaso: 'Ahora trabajamos para que baje el precio del kWh.',
    ficha: {
      objetivo: 'La empresa instaló puntos de recarga para vehículos eléctricos en sus instalaciones.',
      norma: 'El artículo 4 del Real Decreto-ley 29/2021 obligó a los aparcamientos de edificios no residenciales con más de 20 plazas a disponer de estaciones de recarga antes del 1 de enero de 2023. Con carácter general, exige una estación por cada 40 plazas o fracción hasta 1.000 plazas, y una más por cada 100 plazas adicionales o fracción.',
      actuaciones: 'STR propuso instalar los puntos de recarga y, ante la negativa inicial de la empresa, insistió y le demostró que la norma la obligaba a hacerlo. Finalmente se instalaron.',
      cuando: ''
    }
  },
  {
    id: 'ropa-laboral', tipo: 'logro', titulo: 'Mejoras de ropa laboral', fecha: '',
    estado: 'conseguido', categoria: 'Seguridad y salud laboral',
    resumen: 'Cazadoras de alta visibilidad para quien trabaja en exteriores y una primera mejora del calzado de seguridad.',
    enlace: 'actividad-informacion-sindical.html?ficha=ropa-laboral', relacionado: '',
    mostrarEstado: true,
    siguientePaso: 'Seguimos trabajando para mejorar el calzado de seguridad.',
    ficha: {
      objetivo: [
        'Cazadoras amarillas de alta visibilidad para las personas que trabajan en zonas exteriores.',
        'Mejora del calzado de seguridad para los departamentos que trabajan en exteriores. Es una mejora parcial: STR la considera insuficiente y sigue pidiendo más.'
      ],
      actuaciones: [
        'Cazadoras: demostramos a la empresa que quienes trabajaban en zonas exteriores corrían peligro por no poder ser vistos. La empresa las incorporó.',
        'Calzado: demostramos que era necesario mejorar el calzado de seguridad para los departamentos que trabajan en exteriores. Tras varias propuestas de STR, la empresa aplicó una mejora. Para nosotros se queda corta y seguimos reclamando.'
      ],
      cuando: ''
    }
  }
];

export function ordenarPorFecha(entradas) {
  return [...entradas].sort((a, b) => b.fecha.localeCompare(a.fecha));
}

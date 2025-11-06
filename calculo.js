document.getElementById('formulario').addEventListener('submit', function(event) {
    event.preventDefault();  // Prevenir el envío del formulario

    // Mostrar el spinner de carga
    document.getElementById('loading-spinner').style.display = 'block';
    document.getElementById('resultados').style.display = 'none';
    document.getElementById('chart-container').style.display = 'none';

    // Obtener los valores del formulario
    const P = parseFloat(document.getElementById('P').value);
    const L = parseFloat(document.getElementById('L').value);
    const n = parseInt(document.getElementById('n').value, 10);
    const I = parseFloat(document.getElementById('I').value);
    const D = parseFloat(document.getElementById('D').value);

    // Función CRF
    function crf(i, n) {
        if (Math.abs(i) < 1e-12) return 1.0 / n;
        const a = Math.pow(1.0 + i, n);
        return (i * a) / (a - 1.0);
    }

    // Función de Costo Anual
    function anual_cost(P, L, n, D, i) {
        return (P - L) * crf(i, n) + L * i + D;
    }

    // Función f(i) = CA(i) - I
    function f(P, L, n, I, D, i) {
        return anual_cost(P, L, n, D, i) - I;
    }

    // Búsqueda por bisección con encerramiento
    let lo = 0.0, hi = 0.1;
    let flo = f(P, L, n, I, D, lo);
    let fhi = f(P, L, n, I, D, hi);

    while (flo * fhi > 0.0 && hi < 10.0) {
        hi *= 2.0;
        fhi = f(P, L, n, I, D, hi);
    }

    let tol = 1e-12;
    for (let it = 0; it < 300; ++it) {
        const mid = 0.5 * (lo + hi);
        const fmid = f(P, L, n, I, D, mid);

        if (Math.abs(fmid) < tol || Math.abs(hi - lo) < tol) {
            lo = hi = mid;
            break;
        }

        if (flo * fmid <= 0.0) {
            hi = mid; fhi = fmid;
        } else {
            lo = mid; flo = fmid;
        }
    }

    const i_star = 0.5 * (lo + hi);
    const CA_star = anual_cost(P, L, n, D, i_star);

    // Mostrar los resultados
    document.getElementById('i_star_value').textContent = (i_star * 100).toFixed(2) + ' %';
    document.getElementById('ca_star_value').textContent = CA_star.toFixed(2);
    document.getElementById('I_value').textContent = I.toFixed(2);
    document.getElementById('difference_value').textContent = (CA_star - I).toFixed(2);

    // Mostrar los resultados en la vista
    document.getElementById('resultados').style.display = 'block';

    // Ocultar el spinner de carga
    document.getElementById('loading-spinner').style.display = 'none';

    // Mostrar gráfico
    showGraph(i_star, CA_star, I);

    // Funcionalidad para exportar a CSV
    document.getElementById('export-csv').addEventListener('click', function() {
        exportCSV(i_star, CA_star, I);
    });
});

// Función para mostrar el gráfico
function showGraph(i_star, CA_star, I) {
    const ctx = document.getElementById('result-chart').getContext('2d');

    // Si ya existe un gráfico, destruirlo antes de crear uno nuevo
    if (window.chartInstance) {
        window.chartInstance.destroy();  // Destruir el gráfico anterior
    }

    // Crear un nuevo gráfico con los datos actualizados
    window.chartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['i* (Tasa de interés)', 'CA(i*) (Costo Anual)', 'Ingreso Anual (I)'],
            datasets: [{
                label: 'Resultados',
                data: [i_star * 100, CA_star, I],
                backgroundColor: ['#4CAF50', '#FF5733', '#2196F3'],
                borderColor: ['#388E3C', '#C0392B', '#1976D2'],
                borderWidth: 1
            }]
        },
        options: {
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        }
});
    // Mostrar el gráfico
    document.getElementById('chart-container').style.display = 'block';
}

// Función para exportar los resultados a CSV
function exportCSV(i_star, CA_star, I) {
    let csvContent = "data:text/csv;charset=utf-8,";

    // Crear el encabezado del CSV (usando punto y coma como delimitador)
    csvContent += "I;CA(i*);Diferencia CA - I;i* (Tasa de interés)\n";

    // Agregar los valores a exportar (con punto y coma como delimitador)
    csvContent += `${I.toFixed(2)};${CA_star.toFixed(2)};${(CA_star - I).toFixed(2)};${(i_star * 100).toFixed(2)}%\n`;

    // Crear el enlace para descargar el archivo CSV
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "resultados.csv");
    document.body.appendChild(link);
    link.click();
}

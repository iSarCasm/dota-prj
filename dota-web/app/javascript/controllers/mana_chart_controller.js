import { Controller } from "@hotwired/stimulus"

export default class extends Controller {
  static values = { rows: Array }

  connect() {
    // Summary may be selected when Turbo inserts the analysis.
    this.observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) {
        this.observer.disconnect()
        this.draw()
      }
    })
    this.observer.observe(this.element.parentElement)
  }

  disconnect() {
    this.observer.disconnect()
    this.chart?.destroy()
    this.chart = null
  }

  async draw() {
    await import("chart.js")
    if (!this.element.isConnected || this.chart) return

    const rows = this.rowsValue
    const ticks = { color: "rgba(255,255,255,0.8)" }
    const grid = { color: "rgba(255,255,255,0.1)" }
    this.chart = new window.Chart(this.element, {
      type: "line",
      data: {
        labels: rows.map(row => Math.trunc(row[1] / 60)),
        datasets: [{
          label: "Mana %",
          data: rows.map(row => row[4]),
          borderColor: "rgb(34, 139, 230)",
          backgroundColor: "rgba(34, 139, 230, 0.1)",
          fill: true,
          tension: 0.2,
          pointRadius: 0,
          pointHoverRadius: 4
        }]
      },
      options: {
        plugins: {
          legend: { labels: { color: "#fff" } },
          tooltip: {
            intersect: false,
            mode: "index",
            callbacks: {
              title: ([item]) => {
                const [, seconds, mana] = rows[item.dataIndex]
                const time = Math.round(Math.abs(seconds))
                return `${seconds < 0 ? "-" : ""}${Math.floor(time / 60)}m ${time % 60}s · Mana: ${Math.round(mana * 100) / 100}`
              },
              label: item => `${Math.round(item.parsed.y)}%`
            }
          }
        },
        scales: {
          x: { title: { display: true, text: "Time (min)", color: "#fff" }, ticks, grid },
          y: { title: { display: true, text: "Mana %", color: "#fff" }, min: 0, max: 100, ticks, grid }
        }
      }
    })
  }
}

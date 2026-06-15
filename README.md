# 🛡️ Operation Sentinel
**Scale-Agnostic Police Deployment & Dynamic Load Balancing Dashboard**

Operation Sentinel is a centralized web dashboard engineered for Police Control Rooms to schedule, deploy, and dynamically rotate police personnel during major public events. Designed to be entirely scale-agnostic, the system functions flawlessly whether managing a Micro-scale localized compound or a Macro-scale sprawling metropolitan area.

---

## 🚀 Live Demo
**https://operation-sentinel-mubf.vercel.app/**

---

## 🧠 Core Architecture & Features

This system replaces hardcoded deployment sheets with a **living mathematical ecosystem**, executing zero-sum resource allocation in real-time.

### Stage 1: Dynamic Setup & Geospatial Heatmap
* **No Hardcoding:** Accepts fully variable inputs for Total Force ($F$), Force Composition (Command down to Sector Duty), and Total Zones ($Z$).
* **Zone Configuration:** Admins assign Size ($S$) and Density/Threat ($D$) scores (1-10) to map sectors. 
* **Live Heatmap:** Geospatial integration (React-Leaflet) renders zones dynamically, color-coded strictly by their current threat level (Green for quiet, Red for high-risk).

### Stage 2: The Static Roster & Proportional Math
Reserves a strict 15% Global Standby Pool. The active force is distributed using a Proportional Distributor based on a normalized Z-Score, prioritizing Density over Size:

$$Z_{score} = \frac{w_s \cdot S + w_d \cdot D}{w_s + w_d}$$

* **The Scheduler:** Automatically generates a 30-day, 3-shift calendar (Morning: 06:00–14:00, Evening: 14:00–22:00, Night: 22:00–06:00).
* **Hierarchy Rest Rules:** Enforces a strict 8-hour minimum rest for Sector Duty (SI/Constables) and a 12-hour minimum rest for Zone Managers (DSP/Inspectors).
* **O(1) Hash Map:** Prevents overlapping assignments and guarantees no officer is deployed to two zones simultaneously.

### Stage 3: The Mid-Shift Chaos Engine
A dynamic load-balancing engine to handle mid-shift crises. When an admin triggers a "Density Spike" (altering $D$ mid-shift), the system calculates the exact troop deficit:

$$\Delta T = T_{new} - T_{current}$$

It then executes a **Cascading Auto-Resolution Engine**:
1. **Step A (Adjacent Pooling):** Siphons troops from connected low-density ("Green") zones without dropping them below safe minimums.
2. **Step B (Global Reserve):** Patches remaining deficits using the 15% standby pool.
3. **Step C (Escalation):** If reserves hit zero, the system halts and triggers a "Critical Alert" for manual override.

### Stage 4: Scale, Concurrency & Edge Cases
* **Fatigue Tracking:** Officers accumulate weighted fatigue points (heavier for night shifts). The scheduler physically blocks high-fatigue officers (Score $\ge$ 6) from being deployed to heavy "Red Zones" the following day.
* **Optimistic Concurrency Control (OCC):** Simulates database locking. If two admins attempt to resolve conflicts simultaneously, version-checking prevents duplicate assignments and data corruption.
* **Mass Absence Auto-Patch:** Simulates a 10% sudden force absence, utilizing Stage 3 routing rules to automatically patch the grid before the shift begins.

---

## 🛠️ Tech Stack
* **Frontend Framework:** React.js
* **State Management / OCC Simulation:** Zustand 
* **Geospatial Rendering:** React-Leaflet & Leaflet.js
* **Styling:** Tailwind CSS

---

## 🏆 Hackathon Rubric Alignment
This project was strictly engineered to fulfill the 20-point rubric criteria:

| Criterion | Points | Implementation in Sentinel |
| :--- | :--- | :--- |
| **Algorithmic Logic** | 4/20 | Proportional $Z_{score}$ math & cascading $\Delta T$ auto-resolution routing. |
| **System Architecture** | 5/20 | State-level OCC lock simulation, strict hierarchy enforcement, O(1) hash maps. |
| **UI/UX** | 4/20 | Dark-mode tactical map, dynamic roster inspection modals, live visual Heatmap. |
| **Scalability** | 4/20 | 100% dynamic variable inputs. No hardcoded limits for Force ($F$) or Zones ($Z$). |
| **Edge Cases** | 3/20 | Automated 10% Mass Absence patching and daily Fatigue tracking blockades. |

---

## ⚙️ Local Installation
```bash
git clone [https://github.com/YourUsername/operation-sentinel.git](https://github.com/YourUsername/operation-sentinel.git)
cd operation-sentinel
npm install
npm start
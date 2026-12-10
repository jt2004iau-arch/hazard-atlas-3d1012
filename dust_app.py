
import tkinter as tk
from tkinter import messagebox

from backend.engines.dust import plot_dust


def run_simulation():
    try:
        wind = float(wind_entry.get())
        diffusion = float(diffusion_entry.get())
        duration = float(duration_entry.get())
        concentration = float(concentration_entry.get())

        if diffusion < 0 or duration <= 0 or concentration < 0:
            raise ValueError("Invalid input values")

        plot_dust(wind, diffusion, duration, concentration)

    except ValueError:
        messagebox.showerror(
            "Input Error",
            "Enter valid numbers. Diffusion and concentration "
            "must be non-negative, and duration must be positive."
        )


root = tk.Tk()
root.title("Dust Storm Simulator")
root.geometry("400x350")

tk.Label(
    root, text="Dust Storm Simulator",
    font=("Arial", 17, "bold")
).pack(pady=15)


def create_input(label, default):
    tk.Label(root, text=label).pack()

    entry = tk.Entry(root)
    entry.insert(0, default)
    entry.pack(pady=4)

    return entry


wind_entry = create_input("Wind Speed (m/s)", "10")
diffusion_entry = create_input("Diffusion (m²/s)", "50")
duration_entry = create_input("Duration (seconds)", "600")
concentration_entry = create_input(
    "Initial Concentration (kg/m³)", "0.001"
)

tk.Button(
    root,
    text="Run Simulation",
    command=run_simulation,
    bg="#d6a46a",
    font=("Arial", 12, "bold")
).pack(pady=20)

root.mainloop()


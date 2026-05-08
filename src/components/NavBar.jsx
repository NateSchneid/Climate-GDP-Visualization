import { NavLink } from "react-router-dom";
import styles from "../styles/NavBar.module.css";

export default function NavBar() {
  return (
    <nav className={styles.nav}>
      <span className={styles.brand}>CS573 Final Project</span>
      <div className={styles.links}>
        <NavLink to="/" end className={({ isActive }) => isActive ? `${styles.link} ${styles.active}` : styles.link}>Map</NavLink>
        <NavLink to="/scatter-co2" className={({ isActive }) => isActive ? `${styles.link} ${styles.active}` : styles.link}>GDP vs CO2</NavLink>
        <NavLink to="/scatter-energy" className={({ isActive }) => isActive ? `${styles.link} ${styles.active}` : styles.link}>GDP vs Low-Carbon</NavLink>
      </div>
    </nav>
  );
}

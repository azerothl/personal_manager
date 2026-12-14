import { useState } from 'react';
import DateRangePicker from '@wojtekmaj/react-daterange-picker/dist/entry.nostyle';
import "@wojtekmaj/react-daterange-picker/dist/DateRangePicker.css";
import "react-calendar/dist/Calendar.css";
import { formatPeriod } from '../cv/formatPeriod.mjs';
import styles from './form.module.scss'
export default function FormDiplomes ({className, onSubmit, onClose}) {
    const [diplome, setDiplome] = useState('');
    const [etablissement,setEtablissement] = useState('');
    const [date, setDate] = useState([new Date(),new Date()]);
    const [location, setLocation] = useState('');
    
    const handleSubmit = () => {
        const dateFormat = formatPeriod(date);
        onSubmit({diplome, etablissement, date:dateFormat, location});
    }

    return (
        <div
            className={className}
        >
            <div
                className={styles.flex}
            >
            <label> Diplôme <span className="mendatory">*</span></label>
            <input onChange={e => setDiplome(e.target.value)}/>
            </div>
            <div
            className={styles.flex}
            >
            <label> Etablissement </label>
            <input onChange={e => setEtablissement(e.target.value)}/>
            </div>
            <div
            className={styles.flex}
            >
            <label> Date  <span className="mendatory">*</span></label>
            <DateRangePicker 
                onChange={setDate} 
                value={date}
                maxDetail='year'
                returnValue='range'/>
            </div>
            <div
            className={styles.flex}
            >
            <label> Location </label>
            <input onChange={e => setLocation(e.target.value)}/>
            </div>
            <button onClick={handleSubmit}>Ajouter</button>
            <button onClick={onClose}>Fermer</button>
        </div>
    )
}
import styles from './form.module.scss';
import { useState } from 'react';

export default function FormCompetences ({className, onSubmit, onClose}) {
    const [competence, setCompetence] = useState('');
    const [level, setLevel] = useState(0)

    const handleSubmit = () => {
        onSubmit({competence, level});
    }

    return (
        <div
            className={className}
        >
            <div
                className={styles.flex}
            >
            <label htmlFor="competences-name">Compétence <span className="mendatory">*</span></label>
            <input id="competences-name" onChange={e => setCompetence(e.target.value)}/>
            </div>
            <div
            className={styles.flex}
            >
            <span>
            <label htmlFor="competences-level">Niveau</label>
            </span>
            
            <span>
            <input 
                id="competences-level"
                type='range'  
                onChange={e => setLevel(e.currentTarget.valueAsNumber)}
                min={0}
                max={10}
                step={1}   
                value={level} 
            />
            
            <output htmlFor="competences-level">{level}</output>
            </span>
            
            </div>
            <button onClick={handleSubmit}>Ajouter</button>
            <button onClick={onClose}>Fermer</button>
        </div>
    )
}
import styles from './form.module.scss';
import { useState } from 'react';

export default function FormLanguages ({className, onSubmit, onClose}) {
    const [language, setLanguage] = useState('');
    const [level, setLevel] = useState(0)

    const handleSubmit = () => {
        onSubmit({language, level});
    }

    return (
        <div
            className={className}
        >
            <div
                className={styles.flex}
            >
            <label htmlFor="languages-name">Langue <span className="mendatory">*</span></label>
            <input id="languages-name" onChange={e => setLanguage(e.target.value)}/>
            </div>
            <div
            className={styles.flex}
            >
            <span>
            <label htmlFor="languages-level">Niveau</label>
            </span>
            
            <span>
            <input 
                id="languages-level"
                type='range'  
                onChange={e => setLevel(e.currentTarget.valueAsNumber)}
                min={0}
                max={10}
                step={1}   
                value={level} 
            />
            
            <output htmlFor="languages-level">{level}</output>
            </span>
            
            </div>
            <button onClick={handleSubmit}>Ajouter</button>
            <button onClick={onClose}>Fermer</button>
        </div>
    )
}
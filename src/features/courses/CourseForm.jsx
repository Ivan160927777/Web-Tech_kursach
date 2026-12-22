import {useEffect} from 'react';import {useForm} from 'react-hook-form';
export default function CourseForm({initialValues,onSubmit,submitLabel='Сохранить',busy=false}){
 const {register,handleSubmit,reset,formState:{errors}}=useForm({defaultValues:initialValues||{title:'',description:'',level:'Начальный',published:true}});
 useEffect(()=>{reset(initialValues||{title:'',description:'',level:'Начальный',published:true})},[initialValues,reset]);
 return <section className="form-card"><h2>{submitLabel==='Создать курс'?'Новый курс':'Данные курса'}</h2><form onSubmit={handleSubmit(onSubmit)} noValidate>
 <label>Название<input {...register('title',{required:'Введите название',minLength:{value:2,message:'Минимум 2 символа'},maxLength:{value:120,message:'Максимум 120 символов'}})}/></label>{errors.title&&<p className="form-error">{errors.title.message}</p>}
 <label>Описание<textarea rows="5" {...register('description',{required:'Введите описание',minLength:{value:5,message:'Минимум 5 символов'},maxLength:{value:2000,message:'Максимум 2000 символов'}})}/></label>{errors.description&&<p className="form-error">{errors.description.message}</p>}
 <label>Уровень<select {...register('level',{required:true})}><option>Начальный</option><option>Средний</option><option>Продвинутый</option></select></label>
 <label className="check-label"><input type="checkbox" {...register('published')}/> Опубликован</label>
 <div className="actions"><button className="button button-primary" disabled={busy}>{busy?'Сохранение…':submitLabel}</button></div></form></section>
}

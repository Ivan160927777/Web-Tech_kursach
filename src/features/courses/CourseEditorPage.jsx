import {useNavigate,useParams} from 'react-router-dom';import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query';import CourseForm from './CourseForm';import {coursesApi} from '../../api/client';import Notice from '../../components/Notice';import {useAuth} from '../auth/AuthContext';import {Navigate} from 'react-router-dom';
export function CourseEditorPage({mode = 'create'}) {
    const {id} = useParams(), navigate = useNavigate(), qc = useQueryClient();
    const {user} = useAuth();
    const forbidden = user?.role !== 'TEACHER';
    const editing = mode === 'edit';
    const query = useQuery({queryKey: ['course', id], queryFn: () => coursesApi.get(id), enabled: editing});
    //const mutation=useMutation({mutationFn:values=>editing?coursesApi.update(id,values):coursesApi.create(values),onSuccess:data=>{qc.invalidateQueries({queryKey:['courses']});if(editing)qc.setQueryData(['course',id],data);navigate(editing?`/courses/${id}`:'/courses',{replace:true})}});
    const mutation = useMutation({
        mutationFn: values => {
            const payload = {
                title: values.title,
                description: values.description,
                level: values.level,
                published: values.published,
            };
            return editing
                ? coursesApi.update(id, payload)
                : coursesApi.create(payload);
        },
        onSuccess: data => {
            qc.invalidateQueries({queryKey: ['courses']});
            if (editing) {
                qc.setQueryData(['course', id], data);
            }
            navigate(
                editing ? `/courses/${id}` : '/courses',
                {replace: true}
            );
        },
    });
    if (forbidden) {return <Navigate to="/courses" replace/>;}
    if (editing && query.isLoading) {return <div className="message loading"><i className="spinner"/> Загружаем данные
        курса…</div>;}
    if (editing && query.isError) {return <Notice type="error">{query.error.message}</Notice>;}
    const initial = editing ? query.data : undefined;
    return <>
        <div className="intro">
            <div><span className="eyebrow">УПРАВЛЕНИЕ КОНТЕНТОМ</span>
                <h2>{editing ? 'Редактирование курса' : 'Создание курса'}</h2><p className="muted">Заполните поля и
                    сохраните изменения.</p></div>
        </div>
        {mutation.isError && <Notice type="error">{mutation.error.message}</Notice>}<CourseForm
        key={initial?.id || 'new'} initialValues={initial} onSubmit={v => mutation.mutate(v)}
        submitLabel={editing ? 'Сохранить изменения' : 'Создать курс'} busy={mutation.isPending}/></>
}

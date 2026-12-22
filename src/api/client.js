const API_URL = import.meta.env.VITE_API_URL || "/api";
const TOKEN_KEY = "mini_lms_token";
export const getToken=()=>localStorage.getItem(TOKEN_KEY);
export const saveToken=token=>localStorage.setItem(TOKEN_KEY,token);
export const removeToken=()=>localStorage.removeItem(TOKEN_KEY);
async function request(path,options={}) {
 const headers={"Content-Type":"application/json",...options.headers}; const token=getToken();
 if(token) {headers.Authorization=`Bearer ${token}`;}
 const response=await fetch(`${API_URL}${path}`,{...options,headers});
 if(response.status===204){return null;}
 const data=await response.json().catch(()=>({}));
 if(!response.ok){if(response.status===401){removeToken();window.dispatchEvent(new Event("auth:expired"));}throw new Error(data.error||data.message||`Ошибка HTTP ${response.status}`);}
 return data;
}
const body=data=>({method:"POST",body:JSON.stringify(data)});
export const authApi={
 async login(credentials){const data=await request("/auth/login",{...body(credentials)});saveToken(data.token);return data.user;},
 async signup(credentials){const data=await request("/auth/signup",body(credentials));saveToken(data.token);return data.user;}
};
export const coursesApi={
 list(params={}){const query=new URLSearchParams();Object.entries(params).forEach(([k,v])=>{if(v!==undefined&&v!==null&&v!==""&&v!=="all"){query.set(k,v);}});return request(`/courses${query.size?`?${query}`:""}`);},
 get:id=>request(`/courses/${id}`),
 create:course=>request("/courses",body(course)),
 update:(id,course)=>request(`/courses/${id}`,{method:"PATCH",body:JSON.stringify(course)}),
 remove:id=>request(`/courses/${id}`,{method:"DELETE"}),
 addStudent:(id,username)=>request(`/courses/${id}/students`,body({username})),
 students:id=>request(`/courses/${id}/students`),
 addModule:(id,data)=>request(`/courses/${id}/modules`,body(data)),
 addAssignment:(id,data)=>request(`/courses/${id}/assignments`,body(data))
};
export const lmsApi={
 addLesson:(moduleId,data)=>request(`/modules/${moduleId}/lessons`,body(data)),
 updateLesson:(id,data)=>request(`/lessons/${id}`,{method:"PATCH",body:JSON.stringify(data)}),
 deleteLesson:id=>request(`/lessons/${id}`,{method:"DELETE"}),
 assignments:courseId=>request(`/assignments?courseId=${courseId}`),
 submit:(assignmentId,answer)=>request(`/assignments/${assignmentId}/submissions`,body({answer})),
 submissions:()=>request("/submissions"),
 assignmentSubmissions:id=>request(`/assignments/${id}/submissions`),
 grade:(id,data)=>request(`/submissions/${id}/grade`,body(data)),
 grades:()=>request("/grades")
};

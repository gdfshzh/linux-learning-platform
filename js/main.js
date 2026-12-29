/* 启动入口：挂载 React 应用
   说明：由原单文件打包代码按模块拆分，变量名为打包后的短名；
   各文件按 index.html 中 script 顺序加载，共享全局作用域。 */
var ri=Xt(oa()),j1=new Sr({defaultOptions:{queries:{retry:!1,staleTime:1/0}}}),_g=document.querySelector("[data-app-root]");if(!_g)throw Error("missing app root element");Rg.createRoot(_g).render(ri.jsx(Mg.StrictMode,{children:ri.jsx(Dr,{client:j1,children:ri.jsx("div",{className:"hatch-space-root","data-hatch-space-root":!0,children:ri.jsx(Cg,{})})})}));

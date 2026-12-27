import{a as e,n as t}from"./rolldown-runtime-sJBDdmOt.js";import{t as n}from"./react-DlPsW1c0.js";import{C as r,b as i,r as a,x as o}from"./TimeDisplay-BKwpl2sw.js";import{t as s}from"./jsx-runtime-MKhVqBIO.js";import{c as ee,i as c,n as l,o as u,r as d,s as f,t as p}from"./Button-ByNVqnaz.js";import{a as m,c as h,i as g,l as _,n as v,o as y,r as te,s as ne,u as b}from"./Accordion-DUoo4N4L.js";import{n as x}from"./Table-iUSwxNOK.js";function S(){return(S=t((()=>{_(),b(`h3`,`wm-card-title`)})))()}function C(){return(C=t((()=>{_(),b(`p`,`wm-card-text`)})))()}function w(){return(w=t((()=>{_(),b(`footer`,`wm-card-footer`)})))()}var T,E,D;function O(){return(O=t((()=>{T=s(),E=n(),l(),D=(0,E.forwardRef)(function({loading:e,error:t,onRefresh:n,labels:r,disabled:i,...a},o){return(0,T.jsx)(p,{...a,ref:o,type:`button`,onClick:n,disabled:e||i,"aria-busy":e,children:e?r.loading:t?r.retry:r.idle})})})))()}var k,A,j;function M(){return(M=t((()=>{k=s(),A=n(),c(),j=(0,A.forwardRef)(function({tone:e=`info`,className:t,role:n=`status`,...r},i){return(0,k.jsx)(`div`,{...r,ref:i,role:n,className:d(`wm-alert`,`wm-alert-${e}`,t)})})})))()}function re({systemAlertsData:e,loading:t,error:n,onRefresh:r,loadingContent:i,headingLevel:a=2},o){let s=a===2?`h3`:`h4`;return t&&!e?i:(0,F.jsxs)(F.Fragment,{children:[n&&(0,F.jsx)(`p`,{role:`alert`,children:o(e?`alerts.systemRefreshFailed`:`alerts.systemLoadFailed`)}),e?.length?e.map(e=>(0,F.jsxs)(j,{tone:`warning`,children:[(0,F.jsx)(s,{className:`transit-alert-title`,translate:`no`,children:e.header_text}),e.desc&&(0,F.jsx)(`p`,{translate:`no`,children:e.desc}),e.info_link_url&&(0,F.jsx)(`p`,{style:{marginBottom:0},children:(0,F.jsx)(`a`,{href:e.info_link_url,children:o(`alerts.moreInfo`)})})]},e.id)):n?null:(0,F.jsx)(`p`,{role:`status`,children:o(`alerts.noSystemAlerts`)}),(0,F.jsx)(D,{size:`sm`,onRefresh:r,loading:t,error:n,labels:{idle:o(`alerts.refresh.idle`),loading:o(`alerts.refresh.loading`),retry:o(`alerts.refresh.retry`)}})]})}function N(e){let{t}=ee(`ui`);return(0,F.jsxs)(ne,{children:[(0,F.jsxs)(m,{as:e.headingLevel===3?`h3`:`h2`,className:`transit-alerts-card-heading`,children:[(0,F.jsx)(P.default,{name:`bell`}),t(`alerts.systemAlerts`)]}),(0,F.jsx)(te,{children:re(e,t)})]})}var P,F;function I(){return(I=t((()=>{M(),h(),g(),y(),O(),n(),P=e(o()),f(),F=s(),N.__docgenInfo={description:`Shows the system-wide service alerts and lets the user refresh them.`,methods:[],displayName:`SystemAlertsCard`,props:{loading:{required:!0,tsType:{name:`boolean`},description:`Whether alerts are being loaded or refreshed.`},error:{required:!0,tsType:{name:`boolean`},description:`Whether the last load or refresh failed.`},onRefresh:{required:!0,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:`Called when the user asks to reload the alerts.`},loadingContent:{required:!0,tsType:{name:`ReactNode`},description:`Content shown in place of the alerts while the first load is running.`},systemAlertsData:{required:!0,tsType:{name:`union`,raw:`IAlert[] | undefined`,elements:[{name:`Array`,elements:[{name:`IAlert`}],raw:`IAlert[]`},{name:`undefined`}]},description:"The system-wide alerts to show, or `undefined` if none have loaded."},headingLevel:{required:!1,tsType:{name:`union`,raw:`2 | 3`,elements:[{name:`literal`,value:`2`},{name:`literal`,value:`3`}]},description:`The level of the card's heading, which follows the headings before it on
the page. Each alert's heading is one level lower. Defaults to 2.`}}}})))()}function L(){return(L=t((()=>{v(),i(),h(),g(),y(),O(),x(),n(),u(),f(),a(),r(),s()})))()}function R(){return(R=t((()=>{i(),h(),g(),w(),y(),C(),S(),O(),n(),u(),f(),a(),s()})))()}function z(){return(z=t((()=>{I(),L(),R()})))()}var B,V,H,U,W,G,K,q,J,Y,X,Z,Q;function $(){return($=t((()=>{z(),B=s(),{expect:V,fn:H,userEvent:U,within:W}=__STORYBOOK_MODULE_TEST__,G={title:`Alerts/System alerts`,component:N,args:{systemAlertsData:[{id:1,begin:Date.UTC(2026,0,15,17),end:0,header_text:`Example service notice`,desc:`Sample alert content for reviewing product presentation.`,system_wide_flag:!0,info_link_url:``,route:[],location:[]}],loading:!1,error:!1,onRefresh:H(),loadingContent:(0,B.jsx)(`p`,{role:`status`,children:`Loading system alerts...`})},argTypes:{onRefresh:{control:!1},loadingContent:{control:!1}},parameters:{docs:{description:{component:`Injected sample feed; no service requests. Review initial load, empty receipt, failed load, and stale-data refresh failures.`}}}},K={},q={args:{systemAlertsData:[]}},J={args:{systemAlertsData:void 0,loading:!0}},Y={args:{loading:!0}},X={args:{systemAlertsData:void 0,error:!0},play:async({args:e,canvasElement:t})=>{let n=W(t);await U.click(n.getByRole(`button`,{name:`Try again`})),await V(e.onRefresh).toHaveBeenCalledOnce()}},Z={args:{error:!0}},Q=[`WithNotice`,`Empty`,`Loading`,`Refreshing`,`FailedLoad`,`FailedRefresh`],K.parameters={...K.parameters,docs:{...K.parameters?.docs,source:{originalSource:`{}`,...K.parameters?.docs?.source}}},q.parameters={...q.parameters,docs:{...q.parameters?.docs,source:{originalSource:`{
  args: {
    systemAlertsData: []
  }
}`,...q.parameters?.docs?.source}}},J.parameters={...J.parameters,docs:{...J.parameters?.docs,source:{originalSource:`{
  args: {
    systemAlertsData: undefined,
    loading: true
  }
}`,...J.parameters?.docs?.source}}},Y.parameters={...Y.parameters,docs:{...Y.parameters?.docs,source:{originalSource:`{
  args: {
    loading: true
  }
}`,...Y.parameters?.docs?.source}}},X.parameters={...X.parameters,docs:{...X.parameters?.docs,source:{originalSource:`{
  args: {
    systemAlertsData: undefined,
    error: true
  },
  play: async ({
    args,
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", {
      name: "Try again"
    }));
    await expect(args.onRefresh).toHaveBeenCalledOnce();
  }
}`,...X.parameters?.docs?.source}}},Z.parameters={...Z.parameters,docs:{...Z.parameters?.docs,source:{originalSource:`{
  args: {
    error: true
  }
}`,...Z.parameters?.docs?.source}}}})))()}$();export{q as Empty,X as FailedLoad,Z as FailedRefresh,J as Loading,Y as Refreshing,K as WithNotice,Q as __namedExportsOrder,G as default};
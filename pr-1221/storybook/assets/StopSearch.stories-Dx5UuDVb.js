import{a as e,n as t}from"./rolldown-runtime-sJBDdmOt.js";import{t as n}from"./react-DlPsW1c0.js";import{t as r}from"./jsx-runtime-MKhVqBIO.js";import{a as i,c as a,i as o,n as s,o as c,r as l,s as u,t as d}from"./Button-ByNVqnaz.js";import{r as f,t as p}from"./src-B9blIqtZ.js";function m({label:e,htmlFor:t,hint:n,error:r,hintId:i,errorId:a,labelMode:o=`control`,className:s,children:c,...u}){let d=(0,g.useId)(),f=i??`${d}-hint`,p=a??`${d}-error`,m=g.Children.only(c),_=t||m.props.inputId||m.props.id||`${d}-control`,v=l(m.props[`aria-describedby`],n?f:void 0,r?p:void 0)||void 0;return(0,h.jsxs)(`div`,{...u,className:l(`wm-field`,s),children:[o===`group`?(0,h.jsx)(`div`,{id:`${d}-label`,className:`wm-field-label`,children:e}):(0,h.jsx)(`label`,{htmlFor:_,children:e}),(0,g.cloneElement)(m,{id:_,"aria-describedby":v,...o===`group`?{"aria-labelledby":l(m.props[`aria-labelledby`],`${d}-label`)}:{},...m.props.inputId===void 0?{}:{inputId:_},"aria-invalid":r?!0:m.props[`aria-invalid`]}),n?(0,h.jsx)(`div`,{id:f,className:`wm-field-hint`,children:n}):null,r?(0,h.jsx)(`div`,{id:p,className:`wm-field-error`,children:r}):null]})}var h,g;function _(){return(_=t((()=>{h=r(),g=n(),o()})))()}function v({catalog:e,loading:t,error:n,onRetry:r,renderStopLinks:o,footer:s,inputId:c}){let{t:l}=a(`ui`),u=(0,y.useId)(),p=c??u,h=`${p}-title`,[g,_]=(0,y.useState)(``),v=(0,y.useMemo)(()=>{if(!e)return[];let t=f(e.stops,g),n=t.findIndex(e=>String(e.locid)===g.trim());return n>0&&t.unshift(...t.splice(n,1)),t},[e,g]),S=!!g.trim(),C=e&&(e.incompleteRouteCount>0||e.incompleteDirectionCount>0||e.invalidStopCount>0);return(0,b.jsxs)(`section`,{className:`transit-search-primary`,"aria-labelledby":h,children:[(0,b.jsxs)(`header`,{children:[(0,b.jsx)(`h2`,{id:h,children:l(`search.title`)}),(0,b.jsx)(`p`,{children:l(`search.intro`)})]}),(0,b.jsx)(m,{label:l(`search.inputLabel`),htmlFor:p,children:(0,b.jsx)(`input`,{id:p,className:`wm-input`,type:`search`,autoComplete:`off`,value:g,onChange:e=>_(e.target.value)})}),!e&&t&&!n&&(0,b.jsx)(`p`,{role:`status`,children:l(`search.loading`)}),n&&(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(`p`,{role:`alert`,children:l(`search.loadError`)}),(0,b.jsx)(d,{type:`button`,variant:`secondary`,onClick:r,children:l(`search.retry`)})]}),C&&(0,b.jsx)(`p`,{role:`status`,children:l(`search.partial`)}),e&&S&&(0,b.jsx)(`p`,{role:`status`,children:v.length?v.length>x?l(`search.showingFirst`,{shown:x,total:v.length}):l(`search.matches`,{count:v.length}):l(`search.noMatches`)}),v.length>0&&(0,b.jsx)(`ul`,{className:`transit-search-list`,"aria-label":l(`search.results`),children:v.slice(0,x).map(e=>(0,b.jsxs)(`li`,{className:`transit-search-result`,children:[(0,b.jsxs)(`div`,{children:[(0,b.jsx)(`strong`,{translate:`no`,children:e.desc}),(0,b.jsx)(`small`,{children:(0,b.jsx)(i,{t:l,i18nKey:`search.stopId`,values:{id:e.locid},components:{id:(0,b.jsx)(`span`,{translate:`no`})}})})]}),(0,b.jsx)(`div`,{className:`transit-search-links`,children:o(e)})]},e.locid))}),s&&(0,b.jsx)(`div`,{className:`transit-search-links`,children:s})]})}var y,b,x;function S(){return(S=t((()=>{s(),_(),p(),y=e(n()),c(),u(),b=r(),x=6,v.__docgenInfo={description:`Lets the user search TriMet stops by name or ID and shows up to six
matches, with an exact ID match first.`,methods:[],displayName:`StopSearch`,props:{catalog:{required:!1,tsType:{name:`StopCatalog`},description:`The stops to search. Nothing can be found while it is left out.`},loading:{required:!0,tsType:{name:`boolean`},description:`Whether the stop catalog is loading.`},error:{required:!0,tsType:{name:`boolean`},description:`Whether the stop catalog failed to load.`},onRetry:{required:!0,tsType:{name:`signature`,type:`function`,raw:`() => void`,signature:{arguments:[],return:{name:`void`}}},description:`Called when the user asks to load the stop catalog again.`},renderStopLinks:{required:!0,tsType:{name:`signature`,type:`function`,raw:`(stop: StopCatalogStop) => React.ReactNode`,signature:{arguments:[{type:{name:`StopCatalogStop`},name:`stop`}],return:{name:`ReactReactNode`,raw:`React.ReactNode`}}},description:`Renders the links shown next to a matching stop.`},footer:{required:!1,tsType:{name:`ReactReactNode`,raw:`React.ReactNode`},description:`Links shown under the results. Nothing is shown when left out.`},inputId:{required:!1,tsType:{name:`string`},description:`The ID of the search input. A generated ID is used when left out.`}}}})))()}function C(){return(C=t((()=>{S()})))()}var w,T,E,D,O,k,A,j,M,N,P,F,I,L,R;function z(){return(z=t((()=>{C(),s(),w=r(),{expect:T,fireEvent:E,fn:D,waitFor:O,within:k}=__STORYBOOK_MODULE_TEST__,A={stops:[101,102,103,104,105,106,107].map(e=>({locid:e,desc:`Example Central Station ${e}`,aliases:[`Transit hub`],dir:`E`,lat:45.5,lng:-122.5,seq:1,tp:!1})),routeCount:1,directionCount:1,stopReferenceCount:7,incompleteRouteCount:0,incompleteDirectionCount:0,incompleteRouteNames:[],invalidStopCount:0},j={title:`Search/Stop search`,component:v,args:{catalog:A,loading:!1,error:!1,onRetry:D(),renderStopLinks:e=>(0,w.jsxs)(d,{type:`button`,variant:`secondary`,size:`sm`,children:[`Choose stop `,e.locid]})},argTypes:{onRetry:{control:!1},renderStopLinks:{control:!1}},parameters:{docs:{description:{component:`Search an injected sample catalog. Result actions are inert examples; fetching and navigation belong to the host application.`}}}},M={},N={play:async({canvasElement:e})=>{let t=k(e);E.change(t.getByRole(`searchbox`,{name:`Stop name or ID`}),{target:{value:`Central`}}),await T(await t.findAllByRole(`listitem`)).toHaveLength(6),await T(await t.findByRole(`status`)).toHaveTextContent(`Showing 6 of 7 matches`)}},P={play:async({canvasElement:e})=>{let t=k(e);E.change(t.getByRole(`searchbox`,{name:`Stop name or ID`}),{target:{value:`Missing`}}),await O(()=>T(t.getByRole(`status`)).toHaveTextContent(`No stops match`))}},F={args:{catalog:void 0,loading:!0}},I={args:{catalog:void 0,error:!0}},L={args:{catalog:{...A,incompleteRouteCount:1}}},R=[`Default`,`MatchingStops`,`NoMatches`,`Loading`,`FailedLoad`,`PartialCatalog`],M.parameters={...M.parameters,docs:{...M.parameters?.docs,source:{originalSource:`{}`,...M.parameters?.docs?.source}}},N.parameters={...N.parameters,docs:{...N.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    fireEvent.change(canvas.getByRole("searchbox", {
      name: "Stop name or ID"
    }), {
      target: {
        value: "Central"
      }
    });
    await expect(await canvas.findAllByRole("listitem")).toHaveLength(6);
    await expect(await canvas.findByRole("status")).toHaveTextContent("Showing 6 of 7 matches");
  }
}`,...N.parameters?.docs?.source}}},P.parameters={...P.parameters,docs:{...P.parameters?.docs,source:{originalSource:`{
  play: async ({
    canvasElement
  }) => {
    const canvas = within(canvasElement);
    fireEvent.change(canvas.getByRole("searchbox", {
      name: "Stop name or ID"
    }), {
      target: {
        value: "Missing"
      }
    });
    await waitFor(() => expect(canvas.getByRole("status")).toHaveTextContent("No stops match"));
  }
}`,...P.parameters?.docs?.source}}},F.parameters={...F.parameters,docs:{...F.parameters?.docs,source:{originalSource:`{
  args: {
    catalog: undefined,
    loading: true
  }
}`,...F.parameters?.docs?.source}}},I.parameters={...I.parameters,docs:{...I.parameters?.docs,source:{originalSource:`{
  args: {
    catalog: undefined,
    error: true
  }
}`,...I.parameters?.docs?.source}}},L.parameters={...L.parameters,docs:{...L.parameters?.docs,source:{originalSource:`{
  args: {
    catalog: {
      ...catalog,
      incompleteRouteCount: 1
    }
  }
}`,...L.parameters?.docs?.source}}}})))()}z();export{M as Default,I as FailedLoad,F as Loading,N as MatchingStops,P as NoMatches,L as PartialCatalog,R as __namedExportsOrder,j as default};
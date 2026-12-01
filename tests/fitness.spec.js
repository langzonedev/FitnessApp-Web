const {test,expect}=require('@playwright/test');
test.use({viewport:{width:360,height:800}});
const url='http://127.0.0.1:8000/#workout';
async function add(page,name){await page.getByRole('button',{name:'Add exercise',exact:false}).click();await page.locator('#pickerSearch').fill(name);await page.getByRole('button',{name,exact:true}).click()}
async function choose(page,field,value,index=0){await page.locator('[data-action=openNumber][data-field='+field+']').nth(index).click();await page.locator('#pickerSearch').fill(String(value));await page.locator('#pickerOptions').getByRole('button',{name:String(value),exact:true}).click()}
async function complete(page){await page.getByRole('button',{name:'Mark exercise complete'}).click();await page.getByRole('button',{name:'Finish workout',exact:true}).click()}
test('direct session, individual set choices, confirmation and persistence',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(url);
 await expect(page.getByRole('heading',{name:'Push day'})).toBeVisible();await expect(page.getByRole('button',{name:'Finish workout'})).toBeDisabled();
 await add(page,'Barbell bench press');await choose(page,'kg',50);await choose(page,'reps',10);
 await page.getByRole('button',{name:'＋ Add set'}).click();await expect(page.locator('[data-action=openNumber][data-field=kg]')).toHaveCount(2);await choose(page,'kg',52.5,1);await choose(page,'reps',8,1);
 await expect(page.getByRole('button',{name:'Finish workout'})).toBeDisabled();await page.reload();
 await expect(page.locator('[data-action=openNumber][data-field=kg]').nth(1)).toContainText('52.5');
 await page.getByRole('button',{name:'Mark exercise complete'}).click();await expect(page.getByRole('button',{name:'Finish workout'})).toBeEnabled();
 await choose(page,'reps',9,1);await expect(page.getByRole('button',{name:'Finish workout'})).toBeDisabled();
 await complete(page);await expect(page.getByRole('heading',{name:'Pull day'})).toBeVisible();expect(errors).toEqual([]);
});
test('independent movement history, rotation and correction',async({page})=>{
 await page.goto(url);await add(page,'Barbell bench press');await choose(page,'kg',50);await complete(page);
 await expect(page.getByRole('heading',{name:'Pull day'})).toBeVisible();
 await page.getByText('Workout history',{exact:true}).click();await page.locator('.history-panel details details summary').first().click();await page.getByRole('button',{name:'Edit workout'}).click();
 await choose(page,'kg',55);await page.getByRole('button',{name:'Mark exercise complete'}).click();await page.getByRole('button',{name:'Save workout changes'}).click();await expect(page.getByRole('heading',{name:'Pull day'})).toBeVisible();
 await add(page,'Barbell bench press');await expect(page.locator('.old-value')).toContainText('55');await expect(page.locator('[data-field=kg]')).toContainText('55');await complete(page);
 await add(page,'Front squat');await choose(page,'kg',80);await complete(page);
 await expect(page.getByRole('heading',{name:'Push day'})).toBeVisible();await expect(page.locator('.old-value')).toContainText('55');await expect(page.locator('[data-field=kg]')).toContainText('55');await expect(page.getByRole('button',{name:'Finish workout'})).toBeDisabled();
});
test('selection remains inline, custom exercise, compact responsive layout',async({page})=>{
 await page.goto(url);await page.getByRole('button',{name:'Add exercise',exact:false}).click();await expect(page.getByText('Push exercises',{exact:true})).toBeVisible();await page.locator('#pickerSearch').fill('triceps');await page.getByRole('button',{name:'Triceps pushdown',exact:true}).click();
 await choose(page,'kg',12.5);await page.locator('[data-action=openNumber][data-field=reps]').click();await expect(page.locator('.number-picker')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('.number-picker')).toHaveCount(0);
 await page.getByRole('button',{name:'Add exercise',exact:false}).click();await page.locator('#customExercise').fill('Custom press');await page.getByRole('button',{name:'Create exercise'}).click();await expect(page.getByRole('heading',{name:'Custom press'})).toBeVisible();
 for(const width of [320,360,390,768,1440]){await page.setViewportSize({width,height:800});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();for(const el of await page.locator('.comparison-row button').all()){const box=await el.boundingBox();expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44)}}
});
test('nutrition and body regression and entry recovery',async({page})=>{
 await page.goto(url);await page.getByRole('button',{name:'Nutrition'}).click();await page.locator('#foodName').fill('Banana');await page.getByRole('button',{name:'Add to diary'}).click();await page.locator('.food-event [data-action=editFood]').filter({hasText:'Banana'}).click();await page.locator('[data-action=foodPick][data-field=qty]').click();await page.locator('#foodChoiceOptions').getByRole('button',{name:'2',exact:true}).click();await page.getByRole('button',{name:'Save changes'}).click();await expect(page.locator('.food-event').getByText('2 item',{exact:true})).toBeVisible();
 await page.locator('#foodName').fill('Spaghetti');await page.locator('[data-action=foodPick][data-field=unit]').click();await page.locator('#foodChoiceOptions').getByRole('button',{name:'bowl',exact:true}).click();await page.getByRole('button',{name:'Body',exact:true}).click();await page.getByText('Measurements and settings',{exact:true}).click();await page.locator('[data-action=bodyOpen][data-field=height]').click();await page.locator('[data-action=bodyChoose][data-value="180"]').click();await page.locator('[data-action=bodyOpen][data-field=record]').click();await page.locator('[data-action=bodyChoose][data-value="81"]').click();await page.getByText('Measurements and settings',{exact:true}).click();await expect(page.getByRole('heading',{name:'25.0'})).toBeVisible();await page.getByRole('button',{name:'Nutrition'}).click();await expect(page.locator('#foodName')).toHaveValue('Spaghetti');await expect(page.locator('#unit')).toHaveValue('bowl');await page.getByRole('button',{name:'Add to diary'}).click();await page.locator('.week-days button[aria-pressed=true]').evaluate(el=>{let b=el.previousElementSibling||el.nextElementSibling;b.click()});await expect(page.getByText('Nothing logged yet.')).toBeVisible();await page.getByRole('button',{name:'Today',exact:true}).click();await expect(page.locator('.food-event strong').getByText('Spaghetti')).toBeVisible();
});
test('offline reopening retains draft and completion state',async({page,context})=>{
 await page.goto(url);await add(page,'Barbell bench press');await choose(page,'kg',50);await page.getByRole('button',{name:'Mark exercise complete'}).click();await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await context.setOffline(true);await page.reload();await expect(page.locator('[data-field=kg]')).toContainText('50');await expect(page.getByRole('button',{name:'Finish workout'})).toBeEnabled();
});
test('invalid backup does not erase records; rotation is configurable before first action',async({page})=>{
 page.on('dialog',d=>d.accept());await page.goto(url);await page.getByRole('button',{name:'Settings',exact:true}).click();await page.locator('#split').selectOption('Upper / Lower');await page.getByRole('button',{name:'Change split'}).click();await page.getByRole('button',{name:'Workout',exact:true}).click();await expect(page.getByRole('heading',{name:'Upper day'})).toBeVisible();await page.getByRole('button',{name:'Nutrition'}).click();await page.locator('#foodName').fill('Apple');await page.getByRole('button',{name:'Add to diary'}).click();await page.getByRole('button',{name:'Settings',exact:true}).click();await page.locator('#backup').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"v":1}')});await expect(page.getByRole('status')).toContainText('Invalid or unsupported backup');await page.getByRole('button',{name:'Nutrition'}).click();await expect(page.locator('.food-event strong').getByText('Apple')).toBeVisible();
});

test('nutrition timeline, one-tap favourites, undo, copy and collections',async({page})=>{
 page.on('dialog',d=>d.accept());await page.goto(url);await page.getByRole('button',{name:'Nutrition'}).click();
 await page.locator('#foodName').fill('Apple');await page.getByRole('button',{name:'Add to diary'}).click();
 await expect(page.locator('.food-event')).toHaveCount(1);await expect(page.locator('.event-clock')).toHaveText(/^\d{2}:\d{2}$/);
 await page.locator('.food-favourites button').filter({hasText:'Apple'}).click();await expect(page.locator('.food-event')).toHaveCount(2);
 await page.getByRole('button',{name:'Remove Apple',exact:true}).last().click();await expect(page.locator('.food-event')).toHaveCount(1);await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(page.locator('.food-event')).toHaveCount(2);
 await page.getByText('Repeat a day or collection',{exact:true}).click();await page.locator('#collectionName').fill('Workday');await page.getByRole('button',{name:'Save this day as collection'}).click();
 await page.getByRole('button',{name:'Next week'}).click();await expect(page.locator('.food-event')).toHaveCount(0);
 await page.getByRole('button',{name:'Workday · 2 foods'}).click();await expect(page.locator('.food-event')).toHaveCount(2);await expect(page.locator('.event-clock').first()).toHaveText('—');
 await page.locator('.week-days button[aria-pressed=true]').evaluate(el=>{const d=el.nextElementSibling;if(d)d.click();else document.querySelector('[data-action=weekForward]').click()});
 // Use an explicit selected day with previous day's records via the stored date.
 await page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('fitness.v1'));const today=new Date();today.setDate(today.getDate()-1);const day=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(today.getDate()).padStart(2,'0')].join('-');s.foods.push({id:'yesterday-fixture',name:'Orange',qty:1,unit:'item',date:day,consumedAt:null});localStorage.setItem('fitness.v1',JSON.stringify(s))});
 await page.reload();await page.getByRole('button',{name:'Nutrition'}).click();await page.getByText('Repeat a day or collection',{exact:true}).click();await page.getByRole('button',{name:'Copy previous day'}).click();await expect(page.locator('.food-event strong').getByText('Orange')).toBeVisible();
 await page.getByText('Food statistics',{exact:true}).click();await expect(page.getByText('Compare two weeks')).toBeVisible();
 for(const width of [320,360,768,1440]){await page.setViewportSize({width,height:800});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()}
});
test('food library survives removal, searchable entry and optional time',async({page})=>{
 await page.goto(url);await page.getByRole('button',{name:'Nutrition'}).click();await page.locator('#foodName').fill('Spaghetti');await page.locator('[data-action=foodPick][data-field=unit]').click();await page.locator('#foodChoiceOptions').getByRole('button',{name:'bowl',exact:true}).click();await page.getByText('Time (optional)',{exact:true}).click();await page.locator('#foodClockMode').selectOption('manual');await page.locator('#foodClock').fill('12:30');await page.getByRole('button',{name:'Add to diary'}).click();await expect(page.locator('.event-clock')).toHaveText('12:30');
 await page.getByRole('button',{name:'Remove Spaghetti'}).click();await page.reload();await page.getByRole('button',{name:'Nutrition'}).click();await expect(page.locator('.food-favourites button').filter({hasText:'Spaghetti'})).toBeVisible();await page.locator('#foodName').fill('spag');await page.locator('#foodMatches').getByRole('button',{name:'Spaghetti bowl'}).click();await expect(page.locator('#unit')).toHaveValue('bowl');await page.getByRole('button',{name:'Add to diary'}).click();await expect(page.locator('.food-event strong')).toHaveText('Spaghetti');
});

test('body measurement choices, goal, toggles, custom metric and undo',async({page})=>{
 await page.goto(url);await page.getByRole('button',{name:'Body',exact:true}).click();
 await page.locator('[data-action=bodyOpen][data-field=record]').click();await page.locator('[data-action=bodyChoose][data-value="80"]').click();
 await expect(page.getByRole('heading',{name:'80.0 kg',exact:true})).toBeVisible();await expect(page.locator('.body-chart')).toBeVisible();
 await page.getByText('Optional weight goal',{exact:true}).click();await page.locator('[data-action=bodyOpen][data-field=target]').click();
 await page.locator('[data-action=bodyShift][data-delta="-10"]').click();await page.locator('[data-action=bodyChoose][data-value="70"]').click();await page.getByRole('button',{name:'Save goal',exact:true}).click();
 await expect(page.getByRole('button',{name:'Goal projection'})).toBeVisible();await page.getByRole('button',{name:'Goal projection'}).click();await expect(page.getByRole('button',{name:'Goal projection'})).toHaveAttribute('aria-pressed','false');
 await page.getByText('Measurements and settings',{exact:true}).click();await page.locator('#bodyNewName').fill('Waist');await page.getByRole('button',{name:'Add measurement type'}).click();
 await page.locator('[data-action=bodyOpen][data-field=record]').click();await page.locator('[data-action=bodyChoose][data-value="80"]').click();
 await expect(page.getByRole('heading',{name:'80.0 cm'})).toBeVisible();await page.getByRole('button',{name:'Undo last change'}).click();await expect(page.getByText('No measurements yet.',{exact:true})).toBeVisible();
 await page.reload();await page.getByRole('button',{name:'Body',exact:true}).click();await expect(page.getByRole('heading',{name:'80.0 kg'})).toBeVisible();await expect(page.getByRole('button',{name:'Waist',exact:true})).toBeVisible();
 for(const width of [320,360,768,1440]){await page.setViewportSize({width,height:800});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()}
});

test('dashboard first launch, quick logging, navigation and adaptive shell',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:8000/');await expect(page.getByRole('heading',{name:'Overview'})).toBeVisible();await expect(page.locator('nav button')).toHaveCount(4);
 await page.getByRole('button',{name:'Start workout'}).click();await expect(page.getByRole('heading',{name:'Push day'})).toBeVisible();await page.goBack();await expect(page.getByRole('heading',{name:'Overview'})).toBeVisible();
 await page.getByRole('button',{name:'Add food',exact:true}).click();await expect(page.locator('#foodName')).toBeVisible();await page.locator('#foodName').fill('Banana');await page.getByRole('button',{name:'Add to diary'}).click();
 await page.getByRole('button',{name:'Home',exact:true}).click();await page.getByRole('button',{name:'Log Banana',exact:true}).click();await expect(page.locator('.dashboard-food .dash-label')).toContainText('2 today');await page.getByRole('button',{name:'Undo',exact:true}).click();await expect(page.locator('.dashboard-food .dash-label')).toContainText('1 today');
 for(const width of [320,390,768,1440]){await page.setViewportSize({width,height:800});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()}
 await expect(page.locator('nav')).toHaveCSS('flex-direction','column');await page.setViewportSize({width:360,height:800});await expect(page.locator('nav')).toHaveCSS('flex-direction','row');
 await page.getByRole('button',{name:'View progress'}).click();await expect(page.getByRole('heading',{name:'Progress',exact:true})).toBeVisible();
 await page.goBack();await expect(page.getByRole('heading',{name:'Overview'})).toBeVisible();await page.goForward();await expect(page.getByRole('heading',{name:'Progress',exact:true})).toBeVisible();expect(errors).toEqual([]);
});

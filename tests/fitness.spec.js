const {test,expect}=require('@playwright/test');
test.use({viewport:{width:360,height:800}});
const url='http://127.0.0.1:8000/';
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
 await page.goto(url);await page.getByRole('button',{name:'Nutrition'}).click();await page.locator('#foodName').fill('Banana');await page.getByRole('button',{name:'Add to diary'}).click();await page.getByRole('button',{name:'Edit',exact:true}).click();await page.locator('#qty').fill('2');await page.getByRole('button',{name:'Save changes'}).click();await expect(page.getByText('2 item',{exact:true})).toBeVisible();
 await page.locator('#foodName').fill('Spaghetti');await page.locator('#unit').selectOption('bowl');await page.getByRole('button',{name:'Body',exact:true}).click();await page.locator('#height').fill('180');await page.getByRole('button',{name:'Save height'}).click();await page.locator('#weight').fill('81');await page.getByRole('button',{name:'Save weight'}).click();await expect(page.getByRole('heading',{name:'25.0'})).toBeVisible();await page.getByRole('button',{name:'Nutrition'}).click();await expect(page.locator('#foodName')).toHaveValue('Spaghetti');await expect(page.locator('#unit')).toHaveValue('bowl');await page.getByRole('button',{name:'Add to diary'}).click();await page.getByRole('button',{name:'Previous day',exact:true}).click();await expect(page.getByText('Nothing logged yet.')).toBeVisible();await page.getByRole('button',{name:'Go to today'}).click();await expect(page.locator('.entry strong').getByText('Spaghetti')).toBeVisible();
});
test('offline reopening retains draft and completion state',async({page,context})=>{
 await page.goto(url);await add(page,'Barbell bench press');await choose(page,'kg',50);await page.getByRole('button',{name:'Mark exercise complete'}).click();await page.evaluate(()=>navigator.serviceWorker.ready);await page.reload();await context.setOffline(true);await page.reload();await expect(page.locator('[data-field=kg]')).toContainText('50');await expect(page.getByRole('button',{name:'Finish workout'})).toBeEnabled();
});
test('invalid backup does not erase records; rotation is configurable before first action',async({page})=>{
 page.on('dialog',d=>d.accept());await page.goto(url);await page.getByRole('button',{name:'Settings',exact:true}).click();await page.locator('#split').selectOption('Upper / Lower');await page.getByRole('button',{name:'Change split'}).click();await page.getByRole('button',{name:'Workout',exact:true}).click();await expect(page.getByRole('heading',{name:'Upper day'})).toBeVisible();await page.getByRole('button',{name:'Nutrition'}).click();await page.locator('#foodName').fill('Apple');await page.getByRole('button',{name:'Add to diary'}).click();await page.getByRole('button',{name:'Settings',exact:true}).click();await page.locator('#backup').setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"v":1}')});await expect(page.getByRole('status')).toContainText('Invalid or unsupported backup');await page.getByRole('button',{name:'Nutrition'}).click();await expect(page.locator('.entry strong').getByText('Apple')).toBeVisible();
});

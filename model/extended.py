"""Positions in key units from the left edge and number row."""
def extended(rows,full):
    rows[0][0]=dict(code='Backquote',label='`',sub='~')
    rows[-1][5]=dict(code='MetaRight',label='Super',width=1.25)
    def key(row,x,code,label=None,**opts):
        rows[row].append(dict(x=x,code=code,label=label or code,**opts))
    def function(x,code,label=None):
        key(0,x,code,label,y=-1.5)
    function(0,'Escape','Esc')
    for i in range(12):
        function(2+i+.5*(i//4),'F'+str(i+1))
    for j,(code,label) in enumerate([('PrintScreen','PrtSc'),('ScrollLock','ScrLk'),('Pause','Pause')]):
        function(15.25+j,code,label)
    for i,(code,label) in enumerate([('Insert','Ins'),('Home','Home'),('PageUp','PgUp'),
                                     ('Delete','Del'),('End','End'),('PageDown','PgDn')]):
        key(i//3,15.25+i%3,code,label)
    for i,direction in enumerate(['Left','Down','Right','Up']):
        key(3 if i==3 else 4,16.25 if i==3 else 15.25+i,'Arrow'+direction,direction)
    if full:
        for j,(code,label) in enumerate([('NumLock','Num'),('NumpadDivide','/'),('NumpadMultiply','*'),('NumpadSubtract','-')]):
            key(0,18.5+j,code,label)
        for j,n in enumerate('789456123'):
            key(1+j//3,18.5+j%3,'Numpad'+n,n)
        key(1,21.5,'NumpadAdd','+',height=2)
        key(3,21.5,'NumpadEnter','Enter',height=2)
        key(4,18.5,'Numpad0','0',width=2)
        key(4,20.5,'NumpadDecimal','.')
    return rows

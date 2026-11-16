import unittest
from grading_order import order_state,nested_order_reason

def member(ref):return {'observationRef':ref}
def view(kind='row',order='unknown',raw=('a','b','c'),display=('b','c','a'),basis='input-geometry'):
    return {'structure':{'kind':kind,'order':order,'memberRefs':list(raw)},'members':[member(r)for r in raw],
            'displayMembers':[member(r)for r in display],
            'displayOrder':{'status':'derived','basis':basis}}
def observations():return {r:{'bbox':{'x':x,'y':0,'width':.05,'height':.05}}for r,x in [('a',.7),('b',.1),('c',.4)]}

class OrderAdmission(unittest.TestCase):
    def test_input_geometry_uses_display_order_but_retains_raw(self):
        s=view();self.assertEqual(order_state(s,observations(),{}),'correct');self.assertEqual(s['structure']['memberRefs'],['a','b','c'])
        s['displayMembers']=[member('a'),member('b'),member('c')];self.assertEqual(order_state(s,observations(),{}),'wrong')
    def test_geometry_cannot_promote_pile_cluster_grid_or_unproven_source(self):
        for kind in ['pile','cluster','grid']:
            self.assertEqual(order_state(view(kind=kind),observations(),{}),'unknown')
        self.assertEqual(order_state(view(basis='invented'),observations(),{}),'unknown')
        s=view();s['displayMembers'].pop();self.assertEqual(order_state(s,observations(),{}),'unknown')
    def test_observed_order_and_comparison_stay_the_same(self):
        self.assertEqual(order_state(view(order='observed',raw=('b','c','a')),observations(),{}),'correct')
        self.assertEqual(order_state(view(order='observed',raw=('a','b','c')),observations(),{}),'wrong')
        o=observations();o['a']['bbox']=None;self.assertEqual(order_state(view(),o,{}),'unknown')
    def test_nested_parts_are_compared_as_parts_and_unknown_child_is_not_certified(self):
        parent=view(raw=('a','b','c'));child=view(kind='pile',order='observed',raw=('b','c'),display=('b','c'))
        parent['allMembers']=parent['members'];parent['members']=[member('a')];parent['parts']=[{'kind':'structure','structureId':'pile'},{'kind':'member','member':member('a')}]
        self.assertEqual(order_state(parent,observations(),{'pile':child}),'correct')
        child['structure']['order']='unknown';self.assertEqual(order_state(parent,observations(),{'pile':child}),'unknown')
    def test_reason_text_is_distinct_for_each_outcome(self):
        self.assertEqual(len({nested_order_reason(s)for s in ['correct','unknown','wrong']}),3)

if __name__=='__main__':unittest.main()
